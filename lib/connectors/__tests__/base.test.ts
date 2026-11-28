import { describe, expect, it } from "vitest";
import { BaseConnector } from "../base";
import type { ConnectorPlugin, ConnectorType } from "../types";

class TestConnector extends BaseConnector {
	readonly type: ConnectorType = "llm";
	protected async _generate(): Promise<unknown> {
		return {};
	}
}

describe("BaseConnector", () => {
	const model = { provider: "openslop", model: "Claude Opus 5" } as const;

	it("stamps its own model onto every generation", async () => {
		const seen: unknown[] = [];
		const c = new TestConnector({
			projectId: "project-1",
			model,
			plugins: [{ name: "spy", beforeGenerate: (p) => (seen.push(p), p) }],
		});
		await c.generate({ prompt: "hi" });
		expect(seen[0]).toEqual({ prompt: "hi", ...model });
	});

	it("fails loudly when transformPrompt throws", async () => {
		const plugins: ConnectorPlugin[] = [
			{
				name: "bad-transform",
				transformPrompt: () => {
					throw new Error("transform failed");
				},
			},
		];
		const c = new TestConnector({ projectId: "project-1", model, plugins });
		await expect(c.generate({ prompt: "hi" })).rejects.toThrow(
			"transform failed",
		);
	});

	it("fails loudly when beforeGenerate throws", async () => {
		const plugins: ConnectorPlugin[] = [
			{
				name: "bad-before",
				beforeGenerate: () => {
					throw new Error("before failed");
				},
			},
		];
		const c = new TestConnector({ projectId: "project-1", model, plugins });
		await expect(c.generate({ prompt: "hi" })).rejects.toThrow("before failed");
	});
});
