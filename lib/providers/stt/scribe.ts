import { z } from "zod";
import { trimmedWords, type TimedToken } from "@/lib/captions/word-captions";

export const ScribeToken = z.object({
	text: z.string(),
	type: z.string(),
	start: z.number().nullish(),
	end: z.number().nullish(),
});

type ScribeToken = z.infer<typeof ScribeToken>;

/** Sounds like laughter are not captions, and Scribe times the spacing between words as tokens of its own. */
const isTimedWord = (token: ScribeToken): token is ScribeToken & TimedToken =>
	token.type === "word" && token.start != null && token.end != null;

export const scribeWords = (tokens: readonly ScribeToken[]) =>
	trimmedWords(tokens.filter(isTimedWord));
