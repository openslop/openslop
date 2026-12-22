import { describe, expect, it } from "vitest";
import { getTemplate } from "../templates";
import { templateBrief } from "../template-brief";

describe("templateBrief", () => {
	it("reads as the sentence the composer shows, with what the user typed trimmed", () => {
		const template = getTemplate("celebrity-death");
		expect(templateBrief(template, "  greatest footballer  ")).toBe(
			`${template.promptPrefix} greatest footballer`,
		);
	});

	it("leaves the input alone without a template", () => {
		expect(templateBrief(undefined, "  a sleepy moon rabbit  ")).toBe(
			"  a sleepy moon rabbit  ",
		);
	});
});
