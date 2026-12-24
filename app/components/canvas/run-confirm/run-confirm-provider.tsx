"use client";

import { useState, type ReactNode } from "react";
import type { Editor } from "slate";
import { useSlateStatic } from "slate-react";
import {
	AlertDialog,
	AlertDialogAction,
	AlertDialogCancel,
	AlertDialogContent,
	AlertDialogDescription,
	AlertDialogFooter,
	AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { sceneLabel } from "@/lib/canvas/constants";
import { requireElement } from "@/lib/canvas/editor-ops";
import { isContentElement } from "@/lib/canvas/guards";
import { parentSceneId, sceneNumberOf } from "@/lib/canvas/scenes";
import { isContentType } from "@/lib/canvas/types";
import { plural } from "@/lib/format";
import { useGenerationQueue } from "@/lib/generation/generation-queue-provider";
import type { GenerationNode, NodeId } from "@/lib/generation/graph";
import {
	planRun,
	type PulledIn,
	type RunPlan,
} from "@/lib/generation/plan-run";
import { ELEMENT_CONFIGS } from "../elements/element-configs";
import { scrollToElement } from "../utils/scroll-to";
import { type ConfirmRun, ConfirmRunContext } from "./confirm-run-context";

/** "Scene 3 · Image", or "Maya's voice" for an asset, which sits ahead of the scenes. */
function placeOf(editor: Editor, { node, label }: PulledIn): string {
	const [element, path] = requireElement(editor, node.id);
	if (!isContentElement(element)) return label;
	const scene = sceneNumberOf(editor.children, parentSceneId(editor, path));
	return `${sceneLabel(scene)} · ${ELEMENT_CONFIGS[element.type].label}`;
}

const typeLabel = ({ request: { connectorType } }: GenerationNode): string =>
	isContentType(connectorType)
		? ELEMENT_CONFIGS[connectorType].label.toLowerCase()
		: "element";

function PulledInRow({
	pulledIn,
	onKeep,
	onShow,
}: {
	pulledIn: PulledIn;
	onKeep: () => void;
	onShow: () => void;
}) {
	const editor = useSlateStatic();
	const place = placeOf(editor, pulledIn);

	return (
		<li className="flex flex-col gap-1 border-t border-border py-2 first:border-t-0">
			<span className="text-label text-foreground">{place}</span>
			<span className="text-label text-muted-foreground">{pulledIn.cause}</span>
			<span className="flex flex-wrap gap-2">
				<Button
					type="button"
					variant="secondary"
					size="xs"
					aria-label={`Keep this one: ${place}`}
					onClick={onKeep}
				>
					Keep this one
				</Button>
				<Button type="button" variant="ghost" size="xs" onClick={onShow}>
					Show the {typeLabel(pulledIn.dependent)} that uses it
				</Button>
			</span>
		</li>
	);
}

// Radix keeps the content mounted through its exit animation, so a closed run stays held, as it was listed, until the next.
type Held = { roots: GenerationNode[]; plan: RunPlan } & (
	| { open: true }
	| { open: false; shown?: NodeId }
);

function PulledInDialog({
	plan,
	onKeep,
	onShow,
	onClosed,
}: {
	plan: RunPlan;
	onKeep: (id: NodeId) => void;
	onShow: (id: NodeId) => void;
	onClosed: () => void;
}) {
	const queue = useGenerationQueue();
	const count = plan.pulledIn.length;
	const copy =
		count > 0
			? {
					title: `This will also regenerate ${count} ${plural(count, "result")}`,
					description:
						"What you asked for uses these, and they are out of date. Keep the ones you want, or change what uses them so it no longer depends on them.",
					action: `Regenerate all ${count}`,
				}
			: {
					title: "Nothing else will regenerate",
					description:
						"Everything outside what you asked for is kept as it is.",
					action: "Generate",
				};

	return (
		<AlertDialogContent onCloseAutoFocus={onClosed}>
			<AlertDialogTitle>{copy.title}</AlertDialogTitle>
			<AlertDialogDescription>{copy.description}</AlertDialogDescription>
			{count > 0 && (
				<ul
					aria-label="Results that will regenerate"
					className="-mx-1 mt-2 max-h-72 overflow-y-auto overscroll-contain px-1"
				>
					{plan.pulledIn.map((entry) => (
						<PulledInRow
							key={entry.node.id}
							pulledIn={entry}
							onKeep={() => onKeep(entry.node.id)}
							onShow={() => onShow(entry.dependent.id)}
						/>
					))}
				</ul>
			)}
			<AlertDialogFooter>
				<AlertDialogCancel>Cancel</AlertDialogCancel>
				<AlertDialogAction
					variant="generate"
					onClick={() => queue.enqueuePlan(plan)}
				>
					{copy.action}
				</AlertDialogAction>
			</AlertDialogFooter>
		</AlertDialogContent>
	);
}

/** Every generate control queues through here, so none replaces results outside what it asked for without saying so. */
export function RunConfirmProvider({ children }: { children: ReactNode }) {
	const queue = useGenerationQueue();
	const [held, setHeld] = useState<Held>();

	const confirmRun: ConfirmRun = (roots) => {
		const plan = planRun(roots, queue);
		if (plan.pulledIn.length === 0) queue.enqueuePlan(plan);
		else setHeld({ roots, plan, open: true });
	};

	const keep = (id: NodeId) =>
		setHeld((current) => {
			if (!current) return current;
			const kept = new Set([...current.plan.kept, id]);
			return { ...current, plan: planRun(current.roots, queue, kept) };
		});

	const close = (shown?: NodeId) =>
		setHeld((current) => current && { ...current, open: false, shown });

	// Closing hands focus back to the button that ran, which cancels any scroll already under way.
	const scrollToShown = () => {
		const shown = held && !held.open && held.shown;
		if (shown) queueMicrotask(() => scrollToElement(shown));
	};

	return (
		<ConfirmRunContext value={confirmRun}>
			{children}
			<AlertDialog open={held?.open ?? false} onOpenChange={() => close()}>
				{held && (
					<PulledInDialog
						plan={held.plan}
						onKeep={keep}
						onShow={close}
						onClosed={scrollToShown}
					/>
				)}
			</AlertDialog>
		</ConfirmRunContext>
	);
}
