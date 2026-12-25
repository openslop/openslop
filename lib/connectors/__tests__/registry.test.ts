import { describe, expect, it, vi } from "vitest";
import { asset, element } from "@/lib/canvas/__tests__/_assets";
import { buildNode } from "@/lib/generation/generation-graph";
import { GenerationQueue } from "@/lib/generation/queue";
import { buildCtx, projectSettings } from "@/lib/generation/__tests__/_context";
import { mockGatewaySuccess } from "./_gateway-mock";

describe("DEFAULT_CONNECTOR_REGISTRY", () => {
	it("waits on the voice of each character a video shows", () => {
		const redVoice = asset("asset_voice", { name: "Red" });
		const video = element("vid", "video", "{{Red}} waves");

		const { dependsOn } = buildNode(video, buildCtx([redVoice, video]));

		expect(dependsOn["Red's voice"]?.id).toBe(redVoice.id);
	});

	it.each([
		["a character sheet", "asset_avatar"],
		["a location", "asset_location"],
		["a prop", "asset_prop"],
		["an image drafted in the media library", "asset_media_image"],
	] as const)("draws %s upright in a portrait project", async (_, type) => {
		const fetch = mockGatewaySuccess({
			id: "drawn",
			type: "image",
			provider: "openslop",
			result: { image: "output.png" },
		});
		const drawn = asset(type, { name: "Red", text: "red hood" });
		const portrait = projectSettings({ aspectRatio: "9:16" });
		const queue = new GenerationQueue();

		queue.enqueueGraph([
			buildNode(drawn, buildCtx([drawn], { settings: portrait })),
		]);

		await vi.waitFor(() => expect(queue.getResult(drawn.id)).toBeTruthy());
		const { width, height } = JSON.parse(
			String(fetch.mock.calls[0]?.[1]?.body),
		);
		expect(height).toBeGreaterThan(width);
	});
});
