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
import { hasEditsSinceResult } from "@/lib/generation/stale-reason";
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

const durationSetting = (
	element: ContentElement,
	version: Version | null,
): DurationSetting => {
	const sec = getDuration(element);
	return {
		sec,
		maxSec: getMaxDuration(element),
		minSec: !version || hasEditsSinceResult(element, version) ? undefined : sec,
	};
};

/** Speech before the first visual belongs to no visual. */
export const estimateVisualSpans = (
	descendants: Descendant[],
	getVersion: (id: string) => Version | null,
): VisualSpan[] => {
	const spans: VisualSpan[] = [];

	for (const [sceneIndex, scene] of descendants.filter(isScene).entries()) {
		for (const element of scene.children) {
			const { role, outputKind } = CONTENT_TYPES[element.type];
			if (role === "foreground") {
				const version = getVersion(element.id);
				spans.push({
					id: element.id,
					type: element.type,
					sceneNumber: sceneIndex + 1,
					words: 0,
					...(outputKind === "video" &&
						!version?.pinned && {
							duration: durationSetting(element, version),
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
