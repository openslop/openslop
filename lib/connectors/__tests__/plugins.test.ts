import { describe, expect, it } from "vitest";
import { runTransformPrompt } from "../plugins";
import type { ConnectorPlugin } from "../types";

describe("plugins", () => {
	it("hands each plugin what the one before it returned, in order", async () => {
		const plugins: ConnectorPlugin[] = [
			{ name: "first", transformPrompt: (prompt) => `${prompt}, first` },
			{ name: "second", transformPrompt: (prompt) => `${prompt}, second` },
		];

		await expect(runTransformPrompt(plugins, "hello", {})).resolves.toBe(
			"hello, first, second",
		);
	});
});
