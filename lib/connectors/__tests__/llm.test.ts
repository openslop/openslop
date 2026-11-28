import { describe, expect, it, vi, beforeEach } from "vitest";
import { HttpLLMConnector } from "../llm/connector";
import type { ConnectorPlugin } from "../types";

function mockJsonResponse(data: unknown) {
	return new Response(JSON.stringify(data), {
		status: 200,
		headers: { "content-type": "application/json" },
	});
}

const llmResult = { text: "Hello", model: "test-model" };
const model = { provider: "openslop", model: "Claude Opus 5" } as const;

describe("BaseLLMConnector", () => {
	beforeEach(() => {
		vi.spyOn(globalThis, "fetch").mockResolvedValue(
			mockJsonResponse(llmResult),
		);
	});

	it("runs transformPrompt plugin", async () => {
		let transformedPrompt = "";
		const plugin: ConnectorPlugin = {
			name: "transform",
			transformPrompt: (p) => {
				transformedPrompt = `transformed: ${p}`;
				return transformedPrompt;
			},
		};
		const connector = new HttpLLMConnector({
			projectId: "project-1",
			model,
			plugins: [plugin],
		});
		await connector.generate({ prompt: "test" });
		expect(transformedPrompt).toBe("transformed: test");
	});

	it("runs plugins in order", async () => {
		const order: string[] = [];
		const plugins: ConnectorPlugin[] = [
			{
				name: "first",
				transformPrompt: (p) => {
					order.push("transform");
					return p;
				},
				beforeGenerate: (p) => {
					order.push("before");
					return p;
				},
			},
		];
		const connector = new HttpLLMConnector({
			projectId: "project-1",
			model,
			plugins,
		});
		await connector.generate({ prompt: "test" });
		expect(order).toEqual(["transform", "before"]);
	});

	it.each([
		[
			"generate",
			(connector: HttpLLMConnector, signal: AbortSignal) =>
				connector.generate({ prompt: "test" }, { signal }),
		],
		[
			"stream",
			(connector: HttpLLMConnector, signal: AbortSignal) =>
				connector.stream({ prompt: "test" }, signal).next(),
		],
	] as const)(
		"hands the caller's abort signal to the %s request",
		async (_, call) => {
			const connector = new HttpLLMConnector({ projectId: "project-1", model });
			const { signal } = new AbortController();

			await call(connector, signal);

			expect(fetch).toHaveBeenCalledWith(
				expect.any(String),
				expect.objectContaining({ signal }),
			);
		},
	);

	it("fails loudly when transformPrompt throws during stream", async () => {
		const connector = new HttpLLMConnector({
			projectId: "project-1",
			model,
			plugins: [
				{
					name: "bad-transform",
					transformPrompt: () => {
						throw new Error("transform failed");
					},
				},
			],
		});
		const gen = connector.stream({ prompt: "test" });
		await expect(gen.next()).rejects.toThrow("transform failed");
	});

	it("fails loudly when beforeGenerate throws during stream", async () => {
		const connector = new HttpLLMConnector({
			projectId: "project-1",
			model,
			plugins: [
				{
					name: "bad-before",
					beforeGenerate: () => {
						throw new Error("before failed");
					},
				},
			],
		});
		const gen = connector.stream({ prompt: "test" });
		await expect(gen.next()).rejects.toThrow("before failed");
	});
});
