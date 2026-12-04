import { describe, expect, it } from "vitest";
import { getTemplate, getTemplateById, TEMPLATES } from "../templates";

describe("templates", () => {
	it("resolves asset names to Blob URLs", () => {
		const [image] = getTemplate("pov-life").referenceImages;

		expect(image).toMatch(/^https?:\/\/.+\/assets\/upload\/template\//);
	});

	it("distinguishes stored ids from catalog ids", () => {
		expect(TEMPLATES.map(({ id }) => getTemplateById(id))).toEqual(TEMPLATES);
		expect(getTemplateById(undefined)).toBeUndefined();
		expect(getTemplateById("removed")).toBeUndefined();
		expect(() => getTemplate("removed")).toThrow(
			'Unknown template id "removed"',
		);
	});
});
