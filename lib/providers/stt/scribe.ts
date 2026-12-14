import { trimmedWords, type TimedToken } from "@/lib/captions/word-captions";

/** A token as Scribe reports it, whichever service runs Scribe. */
type ScribeToken = {
	text: string;
	type: string;
	start?: number | null;
	end?: number | null;
};

/** Sounds like laughter are not captions, and Scribe times the spacing between words as tokens of its own. */
const isTimedWord = (token: ScribeToken): token is ScribeToken & TimedToken =>
	token.type === "word" && token.start != null && token.end != null;

export const scribeWords = (tokens: readonly ScribeToken[]) =>
	trimmedWords(tokens.filter(isTimedWord));
