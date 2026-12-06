import { describe, expect, it } from "vitest";
import { stepAfter, stepBefore, stepsFor } from "../steps";

describe("stepsFor", () => {
	it("goes straight to keys in local mode, whatever was answered", () => {
		expect(stepsFor("local", { kind: "team", run: "openslop" })).toEqual([
			"look",
			"make",
			"setup",
			"keys",
		]);
	});

	it("asks about the studio only for a team or clients", () => {
		expect(stepsFor("hosted", { kind: "solo" })).toEqual([
			"look",
			"make",
			"who",
			"run",
		]);
		expect(stepsFor("hosted", { kind: "clients" })).toEqual([
			"look",
			"make",
			"who",
			"studio",
			"run",
		]);
	});

	it("follows the run choice to keys or funds", () => {
		expect(stepsFor("hosted", { run: "own-keys" })).toEqual([
			"look",
			"make",
			"who",
			"run",
			"setup",
			"keys",
		]);
		expect(stepsFor("hosted", { kind: "team", run: "openslop" })).toEqual([
			"look",
			"make",
			"who",
			"studio",
			"run",
			"funds",
		]);
	});

	it("skips keys when no providers need connecting", () => {
		expect(stepsFor("local", { hasKeys: false })).toEqual([
			"look",
			"make",
			"setup",
		]);
		expect(stepsFor("hosted", { run: "own-keys", hasKeys: false })).toEqual([
			"look",
			"make",
			"who",
			"run",
			"setup",
		]);
	});
});

describe("stepAfter and stepBefore", () => {
	const steps = stepsFor("local", {});

	it("moves one step at a time", () => {
		expect(stepAfter(steps, "make")).toBe("setup");
		expect(stepBefore(steps, "make")).toBe("look");
	});

	it("runs out at either end", () => {
		expect(stepAfter(steps, "keys")).toBeUndefined();
		expect(stepBefore(steps, "look")).toBeUndefined();
	});
});
