import isEqual from "lodash/isEqual";
import { describe, expect, it } from "vitest";
import { CAPTION_PRESETS } from "../caption-presets";

describe("CAPTION_PRESETS", () => {
	it("gives each preset its own look, so picking one selects only that one", () => {
		for (const preset of CAPTION_PRESETS) {
			const matches = CAPTION_PRESETS.filter((other) =>
				isEqual(other.style, preset.style),
			);
			expect(matches.map(({ key }) => key)).toEqual([preset.key]);
		}
	});
});
