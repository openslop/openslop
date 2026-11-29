import type { Descendant } from "slate";
import { isForeground } from "@/lib/canvas/guards";
import { isScene } from "@/lib/canvas/scenes";
import type { ContentElement } from "@/lib/canvas/types";
import type { ElementSnapshot } from "@/lib/generation/snapshots";
import { layoutAttributeSignature } from "../canvas/element-attributes";

const signature = (element: ContentElement) =>
	`${element.id}:${element.type}:${layoutAttributeSignature(element)}`;

/** Add new layout attributes to `LAYOUT_ATTRIBUTE_KEYS`, not here. Text is left out, so a clip's label catches up with its prompt on the next layout change. */
export function getLayoutKey(
	nodes: Descendant[],
	getSnapshot: (id: string) => ElementSnapshot,
): string {
	// Nothing renders an element without a result, but the storyboard shows a scene's foreground.
	const shown = (element: ContentElement) =>
		getSnapshot(element.id).result !== null || isForeground(element);
	return nodes
		.filter(isScene)
		.map((scene) =>
			[scene.id, ...scene.children.filter(shown).map(signature)].join(","),
		)
		.join("|");
}
