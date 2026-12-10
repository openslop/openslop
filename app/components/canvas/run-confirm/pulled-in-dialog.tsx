"use client";

import { useState } from "react";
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
import {
	useGenerationQueue,
	useQueueSelector,
} from "@/lib/generation/generation-queue-provider";
import type { GenerationNode } from "@/lib/generation/graph";
import { planRun, type PulledIn } from "@/lib/generation/plan-run";
import { staleCause } from "@/lib/generation/stale-reason";
import { ELEMENT_CONFIGS } from "../elements/element-configs";
import { scrollToElement } from "../utils/scroll-to";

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
	onShow,
}: {
	pulledIn: PulledIn;
	onShow: (id: string) => void;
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
					aria-label={`Keep ${place} as it is`}
					onClick={() => queue.pin(node)}
				>
					Keep this one
				</Button>
				<Button
					type="button"
					variant="link"
					size="inline"
					onClick={() => onShow(dependent.id)}
				>
					Show the {typeLabel(dependent)} that uses it
				</Button>
			</span>
		</li>
	);
}

/** Lists the stale results a run would replace outside the ones asked for, recounting as rows are kept. */
export function PulledInDialog({
	roots,
	onClose,
	onConfirm,
}: {
	roots: GenerationNode[] | undefined;
	onClose: () => void;
	onConfirm: (roots: GenerationNode[]) => void;
}) {
	const queue = useGenerationQueue();
	// Keeping a row changes a result; only an open dialog rereads on it.
	useQueueSelector((q) => (roots ? q.getResultRevision() : 0));
	// Radix keeps the content mounted through its exit animation.
	const [latched, setLatched] = useState(roots);
	if (roots !== undefined && roots !== latched) setLatched(roots);

	const pulledIn = latched ? planRun(latched, queue).pulledIn : [];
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
									onShow={show}
								/>
							))}
						</ul>
					)}
					<AlertDialogFooter>
						<AlertDialogCancel>Cancel</AlertDialogCancel>
						<AlertDialogAction
							variant="generate"
							onClick={() => onConfirm(latched)}
						>
							{copy.action}
						</AlertDialogAction>
					</AlertDialogFooter>
				</AlertDialogContent>
			)}
		</AlertDialog>
	);
}
