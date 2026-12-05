import { describe, expect, it } from "vitest";
import { getTemplate } from "../templates";
import { templateBrief } from "../template-brief";

describe("templateBrief", () => {
	it("reads as the sentence the composer shows, with what the user typed trimmed", () => {
		expect(
			templateBrief(getTemplate("celebrity-death"), "  greatest footballer  "),
		).toBe("Death of every greatest footballer");
	});

	it("leaves the input alone without a template", () => {
		expect(templateBrief(undefined, "  a sleepy moon rabbit  ")).toBe(
			"  a sleepy moon rabbit  ",
		);
	});
});
