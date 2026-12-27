import { describe, expect, it } from "vitest";
import type { StepPart } from "@/lib/agent/step-runs";
import {
	formatDuration,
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
	it("sums a run up by its time and steps", () => {
		expect(runLabel([reading, thinking], 11.2)).toBe("Worked 12s · 2 steps");
	});

	it("still reads without a recorded time", () => {
		expect(runLabel([reading, thinking])).toBe("Worked · 2 steps");
	});
});

describe("formatDuration", () => {
	it("shows only seconds under a minute", () => {
		expect(formatDuration(11.2)).toBe("12s");
	});

	it("shows minutes and seconds from a minute on", () => {
		expect(formatDuration(71.2)).toBe("1m 12s");
	});
});

describe("runSeconds", () => {
	it("ends a run cut off by the end of the turn there", () => {
		expect(
			runSeconds({ endedAt: 9000, runs: [{ startedAt: 6000 }] }, 0, false),
		).toBe(3);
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

	it("shuts a restored thought the turn was interrupted in the middle of", () => {
		expect(reasoningOpen(false, false, "half a thought")).toBe(false);
	});
});
