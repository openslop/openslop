import { describe, expect, it } from "vitest";
import { BaseConnector } from "../base";
import type { AssetConnectorType } from "../types";

class TestConnector extends BaseConnector {
	readonly type: AssetConnectorType = "image";
	protected async _generate(): Promise<unknown> {
		return {};
	}
}

describe("BaseConnector", () => {
	const model = {
		provider: "openslop",
		model: "Claude Opus 5",
	} as const;

	it("stamps its own model over the one the params carry", async () => {
		const seen: unknown[] = [];
		const c = new TestConnector({
			projectId: "project-1",
			model,
			plugins: [{ name: "spy", beforeGenerate: (p) => (seen.push(p), p) }],
		});
		const params = { prompt: "hi", provider: "openslop", model: "Retired v0" };
		await c.generate(params);
		expect(seen[0]).toEqual({ prompt: "hi", ...model });
	});
});
