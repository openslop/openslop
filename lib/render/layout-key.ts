import type { Descendant } from "slate";
import { isScene } from "@/lib/canvas/scenes";
import type { ContentElement } from "@/lib/canvas/types";
import { LAYOUT_ATTRIBUTE_KEYS } from "../canvas/element-attributes";

const layoutAttributeSignature = (element: ContentElement): string =>
	LAYOUT_ATTRIBUTE_KEYS.map(
		(key) => element.layoutAttributes?.[key] ?? "",
	).join(":");

/** Add new layout attributes to `LAYOUT_ATTRIBUTE_KEYS`, not here. Text is left out, so a clip's label catches up with its prompt on the next layout change. */
export function getLayoutKey(nodes: Descendant[]): string {
	return nodes
		.filter(isScene)
		.flatMap((scene) =>
			scene.children.map(
				(element) =>
					`${scene.id}:${element.id}:${element.type}:${layoutAttributeSignature(element)}`,
			),
		)
		.join("|");
}
