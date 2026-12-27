import { describe, expect, it } from "vitest";
import { runBeforeGenerate, runTransformPrompt } from "../plugins";
import type { ConnectorPlugin } from "../types";

describe("plugins", () => {
	it("runs beforeGenerate sequentially", async () => {
		const order: number[] = [];
		const plugins: ConnectorPlugin[] = [
			{
				name: "first",
				beforeGenerate: (p) => {
					order.push(1);
					return { ...(p as object), tag: "first" };
				},
			},
			{
				name: "second",
				beforeGenerate: (p) => {
					order.push(2);
					return { ...(p as object), tag: "second" };
				},
			},
		];
		const result = await runBeforeGenerate(plugins, { prompt: "hi" }, {});
		expect(order).toEqual([1, 2]);
		expect((result as Record<string, unknown>).tag).toBe("second");
	});

	it("runs transformPrompt sequentially", async () => {
		const plugins: ConnectorPlugin[] = [
			{ name: "prefix", transformPrompt: (p) => `[prefix] ${p}` },
			{ name: "suffix", transformPrompt: (p) => `${p} [suffix]` },
		];
		const result = await runTransformPrompt(plugins, "hello", {});
		expect(result).toBe("[prefix] hello [suffix]");
	});
});
