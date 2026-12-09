"use client";

import { useState } from "react";
import type { Descendant } from "slate";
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
import { getAssets } from "@/lib/canvas/assets";
import { isScene } from "@/lib/canvas/scenes";
import { CONTENT_TYPES, type ElementType } from "@/lib/canvas/types";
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

const isContentType = (type: ElementType): type is keyof typeof CONTENT_TYPES =>
	Object.hasOwn(CONTENT_TYPES, type);

/** "Scene 3 · Image", or whose asset it is when it sits ahead of the scenes. */
function placeOf(nodes: Descendant[], { id, request }: GenerationNode): string {
	const { elementType } = request;
	if (isContentType(elementType)) {
		const scene = nodes
			.filter(isScene)
			.findIndex(({ children }) => children.some((child) => child.id === id));
		const what = ELEMENT_CONFIGS[elementType].label;
		return scene < 0 ? what : `Scene ${scene + 1} · ${what}`;
	}
	const name = getAssets(nodes).find((asset) => asset.id === id)
		?.generationAttributes?.name;
	const what = elementType === "asset_voice" ? "voice" : "picture";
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
	const place = placeOf(editor.children, node);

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

/**
 * Lists the stale results a run would replace outside the ones asked for. It
 * is open while there are roots, and recomputes as rows are kept.
 */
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
	// Keeping a row changes a result, which is what this rereads on.
	useQueueSelector((q) => q.getResultRevision());
	// Radix keeps the dialog mounted through its exit animation; keep the last
	// roots so the content doesn't flash empty after the caller clears them.
	const [latched, setLatched] = useState(roots);
	if (roots !== undefined && roots !== latched) setLatched(roots);

	const pulledIn = latched ? planRun(latched, queue).pulledIn : [];
	const count = pulledIn.length;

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
				<AlertDialogContent className="max-w-md">
					<AlertDialogTitle>
						{count > 0
							? `This will also regenerate ${count} ${plural(count, "result")}`
							: "Nothing else will regenerate"}
					</AlertDialogTitle>
					<AlertDialogDescription>
						{count > 0
							? "What you asked for uses these, and they are out of date. Keep the ones you want, or change what uses them so it no longer depends on them."
							: "Everything outside what you asked for is kept as it is."}
					</AlertDialogDescription>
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
							{count > 0 ? `Regenerate all ${count}` : "Generate"}
						</AlertDialogAction>
					</AlertDialogFooter>
				</AlertDialogContent>
			)}
		</AlertDialog>
	);
}
