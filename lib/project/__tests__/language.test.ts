import { describe, expect, it } from "vitest";
import { AUTO_LANGUAGE, languageLabel } from "@/lib/project/language";

describe("languageLabel", () => {
	it("names Auto and spells out ISO codes", () => {
		expect(languageLabel(AUTO_LANGUAGE)).toBe("Auto");
		expect(languageLabel("es")).toBe("Spanish");
	});
});
