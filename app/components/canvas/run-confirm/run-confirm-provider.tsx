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
import { isContentElement, isContentType } from "@/lib/canvas/guards";
import { parentSceneId, sceneNumberOf } from "@/lib/canvas/scenes";
import { plural } from "@/lib/format";
import { useGenerationQueue } from "@/lib/generation/generation-queue-provider";
import type { GenerationNode } from "@/lib/generation/graph";
import { planRun, type PulledIn } from "@/lib/generation/plan-run";
import { staleCause } from "@/lib/generation/stale-reason";
import { ELEMENT_CONFIGS } from "../elements/element-configs";
import { scrollToElement } from "../utils/scroll-to";
import { type ConfirmRun, ConfirmRunContext } from "./confirm-run-context";

/** "Scene 3 · Image", or whose asset it is when it sits ahead of the scenes. */
function placeOf(editor: Editor, { id }: GenerationNode): string {
	const [element, path] = requireElement(editor, id);
	if (isContentElement(element)) {
		const scene = sceneNumberOf(editor.children, parentSceneId(editor, path));
		return `${sceneLabel(scene)} · ${ELEMENT_CONFIGS[element.type].label}`;
	}
	const what = element.type === "asset_voice" ? "voice" : "picture";
	const name = element.generationAttributes?.name;
	return name ? `${name}'s ${what}` : `A ${what}`;
}

const typeLabel = ({ request: { elementType } }: GenerationNode): string =>
	isContentType(elementType)
		? ELEMENT_CONFIGS[elementType].label.toLowerCase()
		: "element";

function PulledInRow({
	pulledIn: { node, dependent },
	onKeep,
	onShow,
}: {
	pulledIn: PulledIn;
	onKeep: () => void;
	onShow: () => void;
}) {
	const queue = useGenerationQueue();
	const editor = useSlateStatic();
	const place = placeOf(editor, node);

	return (
		<li className="flex flex-col gap-1 border-t border-border py-2 first:border-t-0">
			<span className="text-label text-foreground">{place}</span>
			<span className="text-label text-muted-foreground">
				{staleCause(node, queue)}
			</span>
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
					Show the {typeLabel(dependent)} that uses it
				</Button>
			</span>
		</li>
	);
}

/** Lists the stale results a run would replace outside the ones asked for, recounting as rows are kept. */
function PulledInDialog({
	roots,
	onClose,
	onConfirm,
}: {
	roots: GenerationNode[] | undefined;
	onClose: () => void;
	onConfirm: (roots: GenerationNode[]) => void;
}) {
	const queue = useGenerationQueue();
	// Radix keeps the content mounted through its exit animation.
	const [latched, setLatched] = useState(roots);
	const [kept, setKept] = useState<GenerationNode[]>([]);
	if (roots !== undefined && roots !== latched) {
		setLatched(roots);
		setKept([]);
	}

	const pulledIn = latched
		? planRun(latched, queue, new Set(kept.map(({ id }) => id))).pulledIn
		: [];
	const count = pulledIn.length;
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

	const show = (id: string) => {
		onClose();
		scrollToElement(id);
	};

	const confirm = (run: GenerationNode[]) => {
		for (const node of kept) queue.pin(node);
		onConfirm(run);
	};

	return (
		<AlertDialog
			open={roots !== undefined}
			onOpenChange={(open) => {
				if (!open) onClose();
			}}
		>
			{latched !== undefined && (
				<AlertDialogContent>
					<AlertDialogTitle>{copy.title}</AlertDialogTitle>
					<AlertDialogDescription>{copy.description}</AlertDialogDescription>
					{count > 0 && (
						<ul
							aria-label="Results that will regenerate"
							className="mt-2 max-h-72 overflow-y-auto"
						>
							{pulledIn.map((entry) => (
								<PulledInRow
									key={entry.node.id}
									pulledIn={entry}
									onKeep={() => setKept([...kept, entry.node])}
									onShow={() => show(entry.dependent.id)}
								/>
							))}
						</ul>
					)}
					<AlertDialogFooter>
						<AlertDialogCancel>Cancel</AlertDialogCancel>
						<AlertDialogAction
							variant="generate"
							onClick={() => confirm(latched)}
						>
							{copy.action}
						</AlertDialogAction>
					</AlertDialogFooter>
				</AlertDialogContent>
			)}
		</AlertDialog>
	);
}

/** Every generate control queues through here, so none replaces results outside what it asked for without saying so. */
export function RunConfirmProvider({ children }: { children: ReactNode }) {
	const queue = useGenerationQueue();
	const [held, setHeld] = useState<GenerationNode[] | undefined>();

	const confirmRun: ConfirmRun = (roots) => {
		if (planRun(roots, queue).pulledIn.length === 0) queue.enqueueGraph(roots);
		else setHeld(roots);
	};

	return (
		<ConfirmRunContext value={confirmRun}>
			{children}
			<PulledInDialog
				roots={held}
				onClose={() => setHeld(undefined)}
				onConfirm={(roots) => {
					setHeld(undefined);
					queue.enqueueGraph(roots);
				}}
			/>
		</ConfirmRunContext>
	);
}
