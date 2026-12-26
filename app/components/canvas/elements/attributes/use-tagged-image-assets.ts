"use client";

import compact from "lodash/compact";
import isEqual from "lodash/isEqual";
import { useSlateSelector } from "slate-react";
import { findImageAsset } from "@/lib/canvas/assets";
import type { GeneratableElement } from "@/lib/canvas/types";
import { getPrimaryUrl } from "@/lib/connectors/asset-url";
import { referencedNames } from "@/lib/connectors/name-refs";
import { useQueueSelector } from "@/lib/generation/generation-queue-provider";
import { getPromptText } from "@/lib/generation/inputs";

/** The named assets tagged in the prompt that have an image, which generation adds as references. */
export function useTaggedImageAssets(element: GeneratableElement): string[] {
	const names = referencedNames(getPromptText(element));
	const assets = useSlateSelector(
		(editor) =>
			compact(
				names.map((name) => {
					const id = findImageAsset(editor.children, name)?.id;
					return id && { name, id };
				}),
			),
		isEqual,
	);
	// Joined, so the selector returns a value that compares equal between reads.
	const withImage = useQueueSelector((q) =>
		assets
			.filter(({ id }) => getPrimaryUrl(q.getResult(id), "image"))
			.map(({ name }) => name)
			.join("\n"),
	);
	return withImage ? withImage.split("\n") : [];
}
