import { describe, expect, it } from "vitest";
import { createImageAssetPlugin } from "@/lib/connectors/image/plugins/image-asset";

describe("image-asset plugin", () => {
	it("frames the character's appearance as their turnaround sheet, with no text drawn on it, beside the other params", () => {
		const { beforeGenerate } = createImageAssetPlugin("character");
		const params = {
			prompt: "A young girl with red hair",
			name: "Alice",
			model: "Seedream 5 Lite",
		};
		expect(beforeGenerate?.(params, {})).toEqual({
			prompt:
				"Character turnaround sheet of Alice with exactly three views: a close-up of the face, a full-body front view and a full-body back view. A young girl with red hair. Same look and outfit in every view. Plain light gray background with nothing else on it. No text",
			model: "Seedream 5 Lite",
		});
	});

	it("frames a location as an empty three-quarter view that shows its layout", () => {
		const { beforeGenerate } = createImageAssetPlugin("location");
		expect(
			beforeGenerate?.({ prompt: "A thatched cottage", name: "Cottage" }, {}),
		).toEqual({
			prompt:
				"Wide three-quarter angle view of Cottage, showing its depth and layout. A thatched cottage. Empty of people and animals. No text",
		});
	});

	it("frames a prop as an isolated product shot", () => {
		const { beforeGenerate } = createImageAssetPlugin("prop");
		expect(
			beforeGenerate?.({ prompt: "A silver sword", name: "Sword" }, {}),
		).toEqual({
			prompt:
				"Product shot of Sword. A silver sword. The whole object, alone and centered. Plain light gray background with nothing else on it. No text",
		});
	});

	it("refuses to draw an image of nobody rather than one of 'undefined'", () => {
		const { beforeGenerate } = createImageAssetPlugin("character");
		expect(() =>
			beforeGenerate?.({ prompt: "A young girl with red hair" }, {}),
		).toThrow("needs the character's name");
	});
});
