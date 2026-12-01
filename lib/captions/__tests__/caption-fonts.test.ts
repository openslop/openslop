import { existsSync } from "node:fs";
import path from "node:path";
import { afterEach, describe, expect, it, vi } from "vitest";
import {
	CAPTION_FONT_SPECS,
	CAPTION_FONTS,
	captionFontsFor,
	captionFontStack,
	coversScript,
	fontsForScript,
	loadCaptionFonts,
} from "../caption-fonts";

const HINDI_FACES = [
	"poppins",
	"notoSansDevanagari",
	"hind",
	"mukta",
	"baloo2",
	"teko",
	"rozhaOne",
	"kalam",
];

describe("caption font registry", () => {
	it.each(
		Object.values(CAPTION_FONT_SPECS).flatMap(({ files }) =>
			files.map(({ file }) => file),
		),
	)("ships %s", (file) => {
		expect(existsSync(path.join("public/fonts", file))).toBe(true);
	});

	it("declares which faces draw Devanagari", () => {
		expect(fontsForScript("devanagari")).toEqual(HINDI_FACES);
	});

	it("falls back to a bundled Devanagari face for a face without it", () => {
		expect(captionFontStack("anton")).toBe(
			'"Anton", "Noto Sans Devanagari", sans-serif',
		);
		expect(captionFontStack("kalam")).toBe('"Kalam", cursive');
	});

	it("lists the Devanagari faces first for a Hindi or Marathi project", () => {
		for (const language of ["hi", "mr"] as const) {
			const fonts = captionFontsFor(language);
			expect(fonts.slice(0, HINDI_FACES.length)).toEqual(HINDI_FACES);
			expect([...fonts].sort()).toEqual([...CAPTION_FONTS].sort());
		}
	});

	it("keeps the registry's order for other languages", () => {
		expect(captionFontsFor("en")).toEqual(CAPTION_FONTS);
		expect(captionFontsFor("auto")).toEqual(CAPTION_FONTS);
	});
});

describe("loadCaptionFonts", () => {
	const added: { family: string; source: string; unicodeRange?: string }[] = [];

	afterEach(() => {
		added.length = 0;
	});

	it("loads the Devanagari fallback with its range, after the Latin files", async () => {
		vi.stubGlobal(
			"FontFace",
			class {
				constructor(
					readonly family: string,
					readonly source: string,
					readonly descriptors: { unicodeRange?: string },
				) {}
				async load() {
					return this;
				}
			},
		);
		vi.stubGlobal("document", {
			fonts: {
				add: (face: {
					family: string;
					source: string;
					descriptors: { unicodeRange?: string };
				}) =>
					added.push({
						family: face.family,
						source: face.source,
						unicodeRange: face.descriptors.unicodeRange,
					}),
			},
		});

		await loadCaptionFonts((file) => `/fonts/${file}`, ["anton"]);

		expect(added.map(({ family }) => family)).toEqual([
			"Anton",
			"Noto Sans Devanagari",
			"Noto Sans Devanagari",
			"Noto Sans Devanagari",
			"Noto Sans Devanagari",
		]);
		const noto = added.filter(({ family }) => family !== "Anton");
		expect(noto.map(({ unicodeRange }) => Boolean(unicodeRange))).toEqual([
			false,
			false,
			true,
			true,
		]);
		expect(noto[2]?.unicodeRange).toContain("U+0900-097F");
	});

	it("covers Latin with every face", () => {
		expect(CAPTION_FONTS.every((font) => coversScript(font, "latin"))).toBe(
			true,
		);
	});
});
