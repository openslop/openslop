import { afterEach, describe, expect, it, vi } from "vitest";
import { BLOB_BASE_URL } from "@/lib/blob";
import {
	captionFontLabel,
	captionFontStack,
	loadCaptionFonts,
	UploadedFontSchema,
} from "../caption-fonts";

const UPLOADED = {
	url: "https://blob.example.com/assets/upload/user/abc/Kalam_Bold.ttf",
	name: "Kalam Bold",
};

describe("uploaded caption fonts", () => {
	it("must be a file in our store", () => {
		const stored = `${BLOB_BASE_URL}/assets/upload/user/abc/Kalam.ttf`;
		expect(
			UploadedFontSchema.safeParse({ url: stored, name: "Kalam" }).success,
		).toBe(true);
		expect(
			UploadedFontSchema.safeParse({
				url: "https://evil.example/x.ttf",
				name: "x",
			}).success,
		).toBe(false);
	});

	it("is labelled by the name it was uploaded with", () => {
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
