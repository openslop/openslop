import { describe, expect, it } from "vitest";
import type { RenderElementProps } from "slate-react";
import { splitTextDirection } from "../utils/text-direction";

const baseAttributes = {
	"data-slate-node": "element",
	ref: null,
} satisfies RenderElementProps["attributes"];

describe("splitTextDirection", () => {
	it("lifts dir out of the node attributes", () => {
		const { dir, nodeAttributes } = splitTextDirection({
			...baseAttributes,
			dir: "rtl",
		});

		expect(dir).toBe("rtl");
		expect(nodeAttributes).not.toHaveProperty("dir");
		expect(nodeAttributes).toEqual(baseAttributes);
	});
});
