import { afterEach, describe, expect, it, vi } from "vitest";
import {
	captionFontLabel,
	captionFontStack,
	loadCaptionFonts,
} from "../caption-fonts";

const UPLOADED = {
	url: "https://blob.example.com/assets/upload/user/abc/Kalam%20Bold.ttf",
};

describe("uploaded caption fonts", () => {
	it("is labelled by its file name", () => {
		expect(captionFontLabel(UPLOADED)).toBe("Kalam Bold");
	});

	it("is drawn in a family named after its URL", () => {
		expect(captionFontStack(UPLOADED)).toBe(`"${UPLOADED.url}", sans-serif`);
	});
});

describe("loadCaptionFonts", () => {
	afterEach(() => vi.unstubAllGlobals());

	it("loads an uploaded font from its own URL, not a bundled path", async () => {
		const added: { family: string; source: string }[] = [];
		vi.stubGlobal(
			"FontFace",
			class {
				constructor(
					readonly family: string,
					readonly source: string,
				) {}
				async load() {
					return this;
				}
			},
		);
		vi.stubGlobal("document", {
			fonts: { add: (face: (typeof added)[number]) => added.push(face) },
		});

		await loadCaptionFonts((file) => `/fonts/${file}`, [UPLOADED]);

		expect(added).toEqual([
			expect.objectContaining({
				family: UPLOADED.url,
				source: `url(${UPLOADED.url})`,
			}),
		]);
	});
});
