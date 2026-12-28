"use client";

import { Fragment, useState } from "react";
import { useSlateStatic } from "slate-react";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { Plus } from "@/components/ui/icon";
import { SimpleTooltip } from "@/components/ui/tooltip";
import { findBlockById, removeBlock } from "@/lib/canvas/editor-ops";
import { insertScene } from "@/lib/canvas/insert-scene";
import { useLayout } from "../render-layout-context";
import { StoryboardScene } from "./storyboard-scene";

function SceneInsertHandle({ onInsert }: { onInsert: () => void }) {
	return (
		<SimpleTooltip label="Add scene">
			<button
				type="button"
				aria-label="Add scene"
				onClick={onInsert}
				className="group/insert relative z-10 -mx-2 flex h-16 w-6 shrink-0 items-center justify-center rounded-xs focus-ring"
			>
				<span className="relative flex h-8 w-2 items-center justify-center rounded-xs bg-generate text-generate-foreground transition-[width,background-color,border-radius] duration-200 ease-out group-hover/insert:w-8 group-hover/insert:rounded-md group-hover/insert:bg-generate-hover group-focus-visible/insert:w-8 group-focus-visible/insert:rounded-md group-focus-visible/insert:bg-generate-hover motion-reduce:transition-none">
					<span className="absolute h-3 w-px bg-generate-foreground/60 transition-opacity duration-200 group-hover/insert:opacity-0 group-focus-visible/insert:opacity-0 motion-reduce:transition-none" />
					<Plus className="opacity-0 transition-opacity duration-200 group-hover/insert:opacity-100 group-focus-visible/insert:opacity-100 motion-reduce:transition-none" />
				</span>
			</button>
		</SimpleTooltip>
	);
}

export function Storyboard() {
	const editor = useSlateStatic();
	const { scenes } = useLayout();
	const [deleting, setDeleting] = useState<{
		sceneId: string;
		sceneNumber: number;
	}>();

	const addSceneBefore = (sceneId: string) => {
		const found = findBlockById(editor, sceneId);
		if (!found) throw new Error(`Scene "${sceneId}" is not on the canvas`);
		insertScene(editor, found[1]);
	};

	return (
		<section
			aria-label="Storyboard"
			className="scrollbar-overlay flex shrink-0 items-start overflow-x-auto border-t border-border px-3 py-4"
		>
			{scenes.map((scene, index) => (
				<Fragment key={scene.id}>
					<SceneInsertHandle onInsert={() => addSceneBefore(scene.id)} />
					<StoryboardScene
						scene={scene}
						sceneNumber={index + 1}
						onRequestDelete={() =>
							setDeleting({ sceneId: scene.id, sceneNumber: index + 1 })
						}
					/>
				</Fragment>
			))}
			<SceneInsertHandle
				onInsert={() => insertScene(editor, [editor.children.length])}
			/>
			<ConfirmDialog
				target={deleting}
				onClose={() => setDeleting(undefined)}
				title={({ sceneNumber }) => `Delete scene ${sceneNumber}?`}
				description="This removes the scene and everything in it. Undo from the canvas to bring it back."
				actionLabel="Delete scene"
				onConfirm={({ sceneId }) => removeBlock(editor, sceneId)}
			/>
		</section>
	);
}
