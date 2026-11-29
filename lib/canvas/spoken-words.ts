import type { Descendant } from "slate";
import { getContentElements } from "./scenes";
import { getElementBodyText } from "./osml-serializer";
import { isSpeech } from "./guards";
import type { ContentElement } from "./types";
import { estimateSpeechSec } from "../project/video-length";

const countWords = (text: string) => text.split(/\s+/).filter(Boolean).length;

export const spokenWords = (element: ContentElement) =>
	countWords(getElementBodyText(element));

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
