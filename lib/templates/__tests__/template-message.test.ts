import { describe, expect, it } from "vitest";
import { getTemplate } from "../templates";
import { templateMessage } from "../template-message";

describe("templateMessage", () => {
	it("reads as the sentence the composer shows, with what the user typed trimmed", () => {
		const template = getTemplate("celebrity-death");
		expect(templateMessage(template, "  greatest footballer  ")).toBe(
			`${template.promptPrefix} greatest footballer`,
		);
	});

	it("leaves the brief alone without a template", () => {
		expect(templateMessage(undefined, "  a sleepy moon rabbit  ")).toBe(
			"  a sleepy moon rabbit  ",
		);
	});
});
