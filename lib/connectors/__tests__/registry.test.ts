import { describe, expect, it, vi } from "vitest";
import { asset, element } from "@/lib/canvas/__tests__/_assets";
import type { GeneratableElement } from "@/lib/canvas/types";
import { buildNode } from "@/lib/generation/generation-graph";
import { GenerationQueue } from "@/lib/generation/queue";
import { buildCtx, projectSettings } from "@/lib/generation/__tests__/_context";
import { PREVIOUS_VISUAL, START_FRAME_ATTR } from "../video/start-frame";
import { mockGatewaySuccess } from "./_gateway-mock";

/** What the server is asked for when `element` generates. */
async function requestFor(
	element: GeneratableElement,
	...ctx: Parameters<typeof buildCtx>
) {
	const fetch = mockGatewaySuccess({
		id: "drawn",
		type: "image",
		provider: "openslop",
		result: { image: "output.png", video: "output.mp4" },
	});
	const queue = new GenerationQueue();
	queue.enqueueGraph([buildNode(element, buildCtx(...ctx))]);
	await vi.waitFor(() => expect(queue.getResult(element.id)).toBeTruthy());
	return JSON.parse(String(fetch.mock.calls[0]?.[1]?.body));
}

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
		const drawn = asset(type, { name: "Red", text: "red hood" });

		const { width, height } = await requestFor(drawn, [drawn], {
			settings: projectSettings({ aspectRatio: "9:16" }),
		});

		expect(height).toBeGreaterThan(width);
	});

	it.each([
		["an image", element("drawn", "image", "a lighthouse")],
		["a video", element("drawn", "video", "a lighthouse")],
		["a location", asset("asset_location", { name: "Bay", text: "cliffs" })],
	])("draws %s in the project's art style", async (_, drawn) => {
		const style = asset("asset_style", { text: "cinematic anime" });

		const { prompt } = await requestFor(drawn, [style, drawn]);

		expect(prompt).toContain("cinematic anime");
	});

	it("draws a character by name, as a turnaround sheet of their description", async () => {
		const red = asset("asset_avatar", { name: "Red", text: "red hood" });

		const { prompt } = await requestFor(red, [red]);

		expect(prompt).toMatch(/turnaround.*Red.*red hood/);
	});

	it.each(["image", "video"] as const)(
		"refuses to generate a blank %s for the video that opens on it",
		async (type) => {
			const fetch = vi.spyOn(globalThis, "fetch");
			const style = asset("asset_style", { text: "noir" });
			const blank = element("blank", type, "");
			const video = element("vid", "video", "the door opens", {
				[START_FRAME_ATTR]: PREVIOUS_VISUAL,
			});
			const queue = new GenerationQueue();

			queue.enqueueGraph([buildNode(video, buildCtx([style, blank, video]))]);

			await vi.waitFor(() => expect(queue.isBusy()).toBe(false));
			expect(fetch).not.toHaveBeenCalled();
			expect(queue.outcomes()).toMatchObject({
				blank: { state: "failed" },
				vid: { state: "failed" },
			});
		},
	);
});
