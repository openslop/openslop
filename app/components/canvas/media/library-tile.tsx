"use client";

import { useState } from "react";
import { useSlateStatic } from "slate-react";
import {
	DropdownMenuItem,
	DropdownMenuSub,
	DropdownMenuSubContent,
	DropdownMenuSubTrigger,
} from "@/components/ui/dropdown-menu";
import {
	ActionMenuItems,
	type ActionMenuItem,
} from "@/components/ui/action-menu";
import { ConfirmDeleteDialog } from "@/components/ui/confirm-delete-dialog";
import { Alternative, LayersPlus, MagicCaptions } from "@/components/ui/icon";
import { addElementReferences } from "@/lib/canvas/asset-ops";
import { REFERENCE_IMAGES_ATTR } from "@/lib/connectors/attributes/reference-images";
import { isKindCaptionable, type GeneratableElement } from "@/lib/canvas/types";
import { errorOf } from "@/lib/generation/element-generation";
import {
	useGenerationQueue,
	useQueueSelector,
} from "@/lib/generation/generation-queue-provider";
import { useBuildContext } from "@/lib/generation/use-build-context";
import { captionsNodeId } from "@/lib/captions/captions-job";
import { useCaptionMedia } from "@/lib/captions/use-caption-media";
import type { MediaItem } from "@/lib/project/media";
import { useProject } from "@/lib/project/use-project";
import { toastError } from "@/lib/toast-error";
import { MediaLibraryItem } from "../elements/asset-tiles";
import {
	CAPTIONS_PENDING,
	captionsActions,
	type CaptionsFace,
} from "../elements/captions-menu";
import { TileMenuItem } from "../elements/tile-actions";
import { usesFor, type MediaUse } from "./media-uses";

/** Mounted as the menu opens, so the targets are read from the canvas as it is then. */
function UseAsItems({ item, uses }: { item: MediaItem; uses: MediaUse[] }) {
	const editor = useSlateStatic();
	const queue = useGenerationQueue();
	const buildContext = useBuildContext();
	const run = async (use: MediaUse, element: GeneratableElement) => {
		try {
			await use.apply({ editor, queue, buildContext }, element, item);
		} catch (error) {
			toastError(
				error,
				`Couldn't use ${item.name} as a ${use.label.toLowerCase()}`,
			);
		}
	};
	return uses.map((use) => {
		const targets = use.targets(editor.children, item.kind);
		return (
			<DropdownMenuSub key={use.label}>
				<DropdownMenuSubTrigger disabled={targets.length === 0}>
					{use.label}
				</DropdownMenuSubTrigger>
				<DropdownMenuSubContent className="max-h-64 overflow-y-auto">
					{targets.map(({ label, element }) => (
						<DropdownMenuItem
							key={element.id}
							onSelect={() => run(use, element)}
						>
							{label}
						</DropdownMenuItem>
					))}
				</DropdownMenuSubContent>
			</DropdownMenuSub>
		);
	});
}

/** Where the media can go on the canvas, each use a submenu of its targets. */
function UseAsItem({ item }: { item: MediaItem }) {
	const uses = usesFor(item.kind);
	if (uses.length === 0) return null;
	return (
		<DropdownMenuSub>
			<DropdownMenuSubTrigger>
				<Alternative />
				Use as
			</DropdownMenuSubTrigger>
			<DropdownMenuSubContent className="min-w-40">
				<UseAsItems item={item} uses={uses} />
			</DropdownMenuSubContent>
		</DropdownMenuSub>
	);
}

function AddReferenceItem({
	item,
	elementId,
}: {
	item: MediaItem;
	elementId: string;
}) {
	const editor = useSlateStatic();
	if (item.kind !== "image") return null;
	return (
		<TileMenuItem
			icon={LayersPlus}
			onSelect={() =>
				addElementReferences(editor, elementId, REFERENCE_IMAGES_ATTR, [
					item.url,
				])
			}
		>
			Add to references
		</TileMenuItem>
	);
}

/** A library file's captions: generated from its menu, kept on the file. */
function useMediaCaptions(item: MediaItem) {
	const captionMedia = useCaptionMedia();
	const setMediaCaptions = useProject((state) => state.setMediaCaptions);
	const generation = useQueueSelector((q) =>
		q.getGeneration(captionsNodeId(item.url)),
	);
	const [removing, setRemoving] = useState(false);
	const captions = {
		captioned: item.captions !== undefined,
		error: errorOf(generation),
		generate: () =>
			void captionMedia(item).catch((error: unknown) =>
				toastError(error, `Couldn't generate captions for ${item.name}`),
			),
	};
	return {
		items: captionsActions(captions, () => setRemoving(true)),
		pending: generation.job && CAPTIONS_PENDING[generation.job.state],
		dialog: (
			<ConfirmDeleteDialog
				target={removing ? item.name : undefined}
				onClose={() => setRemoving(false)}
				title={(name) => `Remove ${name}'s captions?`}
				description="Elements already using this file keep their captions. Getting them back means generating them again."
				actionLabel="Remove captions"
				onConfirm={() => setMediaCaptions(item.url, undefined)}
			/>
		),
	};
}

/** Captions as a submenu of their actions; while they generate, the spinner in their place. */
function CaptionsItem({
	items,
	pending,
}: {
	items: ActionMenuItem[];
	pending: CaptionsFace | null;
}) {
	return (
		<DropdownMenuSub>
			<DropdownMenuSubTrigger disabled={pending !== null}>
				{pending?.icon ?? <MagicCaptions />}
				{pending?.label ?? "Captions"}
			</DropdownMenuSubTrigger>
			<DropdownMenuSubContent>
				<ActionMenuItems items={items} />
			</DropdownMenuSubContent>
		</DropdownMenuSub>
	);
}

/** Asks before taking a piece of media out of the project. */
function useDeleteMedia(name: string) {
	const removeMedia = useProject((state) => state.removeMedia);
	const [confirming, setConfirming] = useState(false);
	return {
		request: () => setConfirming(true),
		dialog: (
			<ConfirmDeleteDialog
				target={confirming ? name : undefined}
				onClose={() => setConfirming(false)}
				title={(target) => `Delete ${target}?`}
				description="This deletes it from the project's media. It can't be undone. Elements already using it keep it."
				actionLabel="Delete"
				onConfirm={removeMedia}
			/>
		),
	};
}

/** A piece of the project's media, with what the Media panel can do with it. */
export function LibraryTile({
	item,
	referencesOf,
}: {
	item: MediaItem;
	/** The element the tile adds itself to the references of, when it takes any. */
	referencesOf?: string;
}) {
	const captions = useMediaCaptions(item);
	const remove = useDeleteMedia(item.name);
	return (
		<>
			<MediaLibraryItem
				item={item}
				menu={
					<>
						{referencesOf && (
							<AddReferenceItem item={item} elementId={referencesOf} />
						)}
						{isKindCaptionable(item.kind) && <CaptionsItem {...captions} />}
						<UseAsItem item={item} />
					</>
				}
				onDelete={remove.request}
			/>
			{captions.dialog}
			{remove.dialog}
		</>
	);
}
