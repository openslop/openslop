import "server-only";
import { openai } from "@ai-sdk/openai";
import { cosineSimilarity, embedMany } from "ai";
import compact from "lodash/compact";
import sortBy from "lodash/sortBy";
import type { VoiceInfo, VoiceSearchParams } from "@/lib/connectors/types";

const SEMANTIC_FIELDS = [
	"query",
	"description",
	"accent",
	"pitch",
	"age",
] as const satisfies ReadonlyArray<keyof VoiceSearchParams>;

export function buildQueryText(params: VoiceSearchParams): string {
	return compact(SEMANTIC_FIELDS.map((field) => params[field]))
		.join(" ")
		.trim();
}

export async function rankBySimilarity(
	voices: VoiceInfo[],
	queryText: string,
): Promise<VoiceInfo[]> {
	if (voices.length === 0) return [];

	const {
		embeddings: [query, ...embeddings],
	} = await embedMany({
		model: openai.embedding("text-embedding-3-small"),
		providerOptions: { openai: { dimensions: 512 } },
		values: [queryText, ...voices.map((v) => `${v.name} ${v.description}`)],
	});

	const scored = voices.map((voice, i) => ({
		voice,
		score: cosineSimilarity(query, embeddings[i]),
	}));
	return sortBy(scored, ({ score }) => -score).map(({ voice }) => voice);
}
