import { describe, expect, it } from "vitest";
import {
	generationOf,
	readyGeneration,
} from "@/lib/generation/__tests__/_generations";
import { failedOutcome } from "@/lib/generation/element-generation";
import { elementState } from "../element-state";

const image = { imageUrl: "https://img/a.png", durationSec: 0 };
const STALE = "The prompt changed";

describe("elementState", () => {
	it.each([
		["one that never ran", generationOf(), null, { state: "ungenerated" }],
		["a settled result", readyGeneration(image), null, { state: "generated" }],
		[
			"a drifted result",
			readyGeneration(image),
			STALE,
			{ state: "stale", detail: STALE },
		],
		[
			"an upload, however far the element has drifted",
			readyGeneration({ ...image, uploaded: true }, { pinned: true }),
			STALE,
			{ state: "uploaded" },
		],
		[
			"a failure",
			generationOf(failedOutcome("Provider returned 503")),
			null,
			{ state: "failed", detail: "Provider returned 503" },
		],
		[
			"one waiting its turn",
			generationOf(undefined, { state: "queued" }),
			null,
			{ state: "queued" },
		],
		[
			"one being made again over an old result",
			readyGeneration(image, {}, { state: "generating", startedAt: 0 }),
			STALE,
			{ state: "generating" },
		],
	] as const)("reads %s", (_, generation, staleReason, expected) => {
		expect(elementState("a", generation, staleReason)).toEqual({
			id: "a",
			...expected,
		});
	});
});
