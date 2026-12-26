import isEqual from "lodash/isEqual";
import type { Descendant } from "slate";
import { isSpeech } from "@/lib/canvas/guards";
import { isScene } from "@/lib/canvas/scenes";
import { spokenWords } from "@/lib/canvas/spoken-words";
import {
	CONTENT_TYPES,
	type ContentElement,
	type ContentType,
} from "@/lib/canvas/types";
import type { Version } from "@/lib/generation/element-generation";
import { getPromptText } from "@/lib/generation/inputs";
import { getMaxDuration } from "../canvas/element-attributes";
import { getDuration } from "../canvas/element-playback";

/** A video's `duration` attribute and the longest its model generates. */
export type DurationSetting = {
	sec: number;
	maxSec: number;
	/** The length of a result still in use, since a shorter one means paying for the video again. */
	minSec?: number;
};

/** One visual and the speech after it, up to the next visual. */
export type VisualSpan = {
	id: string;
	type: ContentType;
	sceneNumber: number;
	words: number;
	/** Where generating it sets its length. */
	duration?: DurationSetting;
};

const isUnedited = (element: ContentElement, version: Version | null) =>
	version?.inputs.prompt === getPromptText(element) &&
	isEqual(version.inputs.attributes, element.generationAttributes ?? {});

/** Speech before the first visual belongs to no visual. */
export const estimateVisualSpans = (
	descendants: Descendant[],
	getVersion: (id: string) => Version | null,
): VisualSpan[] => {
	const spans: VisualSpan[] = [];

	for (const [sceneIndex, scene] of descendants.filter(isScene).entries()) {
		for (const element of scene.children) {
			const { role, outputKind } = CONTENT_TYPES[element.type];
			const version = getVersion(element.id);
			if (role === "foreground") {
				spans.push({
					id: element.id,
					type: element.type,
					sceneNumber: sceneIndex + 1,
					words: 0,
					...(outputKind === "video" &&
						!version?.pinned && {
							duration: {
								sec: getDuration(element),
								maxSec: getMaxDuration(element),
								minSec: isUnedited(element, version)
									? getDuration(element)
									: undefined,
							},
						}),
				});
				continue;
			}
			const last = spans.at(-1);
			if (last && isSpeech(element)) last.words += spokenWords(element);
		}
	}

	return spans;
};
