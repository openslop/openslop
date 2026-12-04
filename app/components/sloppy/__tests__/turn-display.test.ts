import { describe, expect, it } from "vitest";
import type { StepPart } from "@/lib/agent/step-runs";
import {
	reasoningOpen,
	runLabel,
	runSeconds,
	workedSeconds,
} from "../turn-display";

const thinking: StepPart = {
	type: "reasoning",
	text: "weighing",
	state: "done",
};
const reading: StepPart = {
	type: "tool-read_script",
	toolCallId: "c1",
	state: "output-available",
	input: {},
	output: "the script",
};

describe("runLabel", () => {
	it("names a run for its latest call, not the thought after it", () => {
		expect(runLabel([reading, thinking])).toBe("Reading script · 2 steps");
	});
});

describe("runSeconds", () => {
	const times = {
		startedAt: 0,
		endedAt: 9000,
		runs: [{ startedAt: 1500, endedAt: 4000 }, { startedAt: 6000 }],
	};

	it("ends a run cut off by the end of the turn there", () => {
		expect(runSeconds(times, 1, false)).toBe(3);
	});
});

describe("workedSeconds", () => {
	it("has no time before the turn has ended", () => {
		expect(workedSeconds({ startedAt: 1000 })).toBeUndefined();
	});
});

describe("reasoningOpen", () => {
	it("opens the thought while it is the newest thing in a live turn", () => {
		expect(reasoningOpen(true, false, "weighing")).toBe(true);
	});

	it("shuts it once Sloppy has moved on", () => {
		expect(reasoningOpen(true, true, "weighing")).toBe(false);
	});

	it("shuts a long thought even while it is the newest thing", () => {
		expect(reasoningOpen(true, false, "x".repeat(601))).toBe(false);
	});

	it("shuts a restored thought the turn was interrupted in the middle of", () => {
		expect(reasoningOpen(false, false, "half a thought")).toBe(false);
	});
});
