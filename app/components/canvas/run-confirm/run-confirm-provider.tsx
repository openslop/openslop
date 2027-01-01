"use client";

import { useCallback, useState, type ReactNode } from "react";
import map from "lodash/map";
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
import { getCanvasElements } from "@/lib/canvas/assets";
import { isContentElement } from "@/lib/canvas/guards";
import { isGeneratable } from "@/lib/canvas/types";
import { parentSceneId, sceneNumberOf } from "@/lib/canvas/scenes";
import { plural } from "@/lib/format";
import { useGenerationQueue } from "@/lib/generation/generation-queue-provider";
import type { NodeId } from "@/lib/generation/graph";
import {
	planRun,
	type PulledIn,
	type RunPlan,
} from "@/lib/generation/plan-run";
import { useLiveNodes } from "@/lib/generation/use-live-nodes";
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
					Show what uses it
				</Button>
			</span>
		</li>
	);
}

// Radix keeps the content mounted through its exit animation, so a closed run keeps the plan it listed.
type Held =
	| { open: true; rootIds: NodeId[]; kept: ReadonlySet<NodeId> }
	| { open: false; plan: RunPlan; shown?: NodeId };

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
						"What you asked for uses these out-of-date results. Keep the ones you want, or change what uses them.",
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

const NO_ROOTS: NodeId[] = [];

/** Every generate control queues through here, so none replaces results outside what it asked for without saying so. */
export function RunConfirmProvider({ children }: { children: ReactNode }) {
	const queue = useGenerationQueue();
	const editor = useSlateStatic();
	const [held, setHeld] = useState<Held>();

	// Planned from the canvas as it is now, so an undo or an edit while open changes the list instead of breaking it.
	const rootIds = held?.open ? held.rootIds : NO_ROOTS;
	const rootElements = useCallback(
		() =>
			getCanvasElements(editor.children)
				.filter(isGeneratable)
				.filter(({ id }) => rootIds.includes(id)),
		[editor, rootIds],
	);
	const roots = useLiveNodes(rootElements);
	const plan = held?.open ? planRun(roots, queue, held.kept) : held?.plan;

	const confirmRun: ConfirmRun = (runRoots) => {
		const first = planRun(runRoots, queue);
		if (first.pulledIn.length === 0) queue.enqueuePlan(first);
		else setHeld({ open: true, rootIds: map(runRoots, "id"), kept: new Set() });
	};

	const keep = (id: NodeId) =>
		setHeld((current) =>
			current?.open
				? { ...current, kept: new Set([...current.kept, id]) }
				: current,
		);

	const close = (shown?: NodeId) =>
		setHeld(plan && { open: false, plan, shown });

	// Closing hands focus back to the button that ran, which cancels any scroll already under way.
	const scrollToShown = () => {
		const shown = held && !held.open && held.shown;
		if (shown) queueMicrotask(() => scrollToElement(shown));
	};

	return (
		<ConfirmRunContext value={confirmRun}>
			{children}
			<AlertDialog open={held?.open ?? false} onOpenChange={() => close()}>
				{plan && (
					<PulledInDialog
						plan={plan}
						onKeep={keep}
						onShow={close}
						onClosed={scrollToShown}
					/>
				)}
			</AlertDialog>
		</ConfirmRunContext>
	);
}
