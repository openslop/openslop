import type { LanguageModelV4Prompt } from "@ai-sdk/provider";
import { describe, expect, it, vi } from "vitest";
import { keepNewestImages, replaceImageUrls } from "../llm/tool-result-images";

const look = (index: number): LanguageModelV4Prompt[number] => ({
	role: "tool",
	content: [
		{
			type: "tool-result",
			toolCallId: `v${index}`,
			toolName: "view_result",
			output: {
				type: "content",
				value: [
					{ type: "text", text: `look ${index}` },
					{
						type: "file",
						mediaType: "image",
						data: {
							type: "url",
							url: new URL(`https://cdn.test/${index}.png`),
						},
					},
				],
			},
		},
	],
});

const looks = (count: number) =>
	Array.from({ length: count }, (_look, index) => look(index));

describe("replaceImageUrls", () => {
	it("swaps every image's URL and keeps everything else in place", async () => {
		const mapped = await replaceImageUrls(looks(2), async (url) => ({
			type: "url",
			url: new URL(url.href.replace("cdn.test", "small.test")),
		}));
		const sent = JSON.stringify(mapped);

		expect(sent).toContain("https://small.test/0.png");
		expect(sent).toContain("https://small.test/1.png");
		expect(sent).not.toContain("cdn.test");
		expect(sent).toContain("look 1");
	});

	it("replaces a URL seen twice once", async () => {
		const map = vi.fn(async (url: URL) => ({ type: "url" as const, url }));

		await replaceImageUrls([look(0), look(0)], map);

		expect(map).toHaveBeenCalledTimes(1);
	});
});

describe("keepNewestImages", () => {
	it("keeps the newest images up to the max, leaving a note where an earlier one was", () => {
		const kept = keepNewestImages(looks(3), { max: 2, batchSize: 1 });

		expect(kept.slice(1)).toEqual([look(1), look(2)]);
		expect(kept[0]).toMatchObject({
			content: [
				{
					output: {
						value: [{ type: "text", text: "look 0" }, { type: "text" }],
					},
				},
			],
		});
	});
});
