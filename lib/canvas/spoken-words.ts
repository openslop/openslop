import type { Descendant } from "slate";
import { getContentElements } from "./scenes";
import { getElementBodyText } from "./osml-serializer";
import { isSpeech } from "./guards";
import type { ContentElement } from "./types";
import { estimateSpeechSec } from "../project/video-length";

// Chinese, Japanese and Thai put no spaces between words.
const wordSegmenter = new Intl.Segmenter(undefined, { granularity: "word" });

export const spokenWords = (element: ContentElement) =>
	[...wordSegmenter.segment(getElementBodyText(element))].filter(
		({ isWordLike }) => isWordLike,
	).length;

export type SpeechEstimate = Pick<ContentElement, "id"> & {
	words: number;
	seconds: number;
};

export const estimateSpeechLengths = (
	descendants: Descendant[],
): SpeechEstimate[] =>
	getContentElements(descendants)
		.filter(isSpeech)
		.map((element) => {
			const words = spokenWords(element);
			return {
				id: element.id,
				words,
				seconds: estimateSpeechSec(words),
			};
		});
