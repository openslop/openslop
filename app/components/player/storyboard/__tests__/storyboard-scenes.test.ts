import { describe, expect, it } from "vitest";
import { content, scene } from "@/lib/canvas/__tests__/_fixtures";
import type { SceneSegment } from "@/lib/render/scene-segments";
import { buildStoryboardItems } from "../storyboard-scenes";

const segment = (sceneId: string, start: number): SceneSegment => ({
	sceneId,
	start,
	duration: 3,
	label: "Scene",
	thumbnail: null,
});

describe("buildStoryboardItems", () => {
	it("numbers scenes by document order", () => {
		const items = buildStoryboardItems(
			[scene([content("image")], "a"), scene([content("video")], "b")],
			[],
		);
		expect(items.map((item) => item.sceneNumber)).toEqual([1, 2]);
	});

	it("takes the seek target from the matching segment", () => {
		const items = buildStoryboardItems(
			[scene([content("image")], "a"), scene([content("image")], "b")],
			[segment("b", 4.5)],
		);
		expect(items.map((item) => item.start)).toEqual([null, 4.5]);
	});

	it("picks the scene's foreground element", () => {
		const items = buildStoryboardItems(
			[scene([content("speech"), content("image")])],
			[],
		);
		expect(items[0].foreground?.id).toBe("image");
	});
});
