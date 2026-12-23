import type { RenderElementProps } from "slate-react";

/** Slate's `dir` would mirror the whole card, so only the element wrapping the text takes it. */
export function splitTextDirection({
	dir,
	...nodeAttributes
}: RenderElementProps["attributes"]) {
	return { dir, nodeAttributes };
}
