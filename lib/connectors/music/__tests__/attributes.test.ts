import { describe, expect, it } from "vitest";
import { musicAttributesFor } from "../attributes";

describe("musicAttributesFor", () => {
	it.each(["MiniMax Music 3", "Mureka 9.5"])(
		"gives %s lyrics in place of the vocals toggle",
		(model) => {
			const { keys } = musicAttributesFor({ provider: "fal", model });
			expect(keys).toContain("lyrics");
			expect(keys).not.toContain("vocals");
		},
	);

	it.each(["Eleven Music v2.5", "Lyria 3.5"])(
		"gives %s the vocals toggle, its lyrics being in the prompt",
		(model) => {
			const { keys } = musicAttributesFor({ provider: "fal", model });
			expect(keys).toContain("vocals");
			expect(keys).not.toContain("lyrics");
		},
	);
});
