import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { BLOB_BASE_URL } from "@/lib/blob";
import {
	CAPTION_FONT_SPECS,
	captionFontLabel,
	captionFontStack,
	UploadedFontSchema,
} from "../caption-fonts";

const publicFont = (file: string) => join("public", "fonts", file);

function bundledFiles(
	spec: (typeof CAPTION_FONT_SPECS)[keyof typeof CAPTION_FONT_SPECS],
) {
	if (!("slices" in spec)) return spec.files.map(({ file }) => file);
	const slices: { file: string; unicodeRange: string }[] = JSON.parse(
		readFileSync(publicFont(spec.slices), "utf8"),
	);
	expect(
		slices.every(({ unicodeRange }) => unicodeRange.startsWith("U+")),
	).toBe(true);
	return slices.map(({ file }) => file);
}

describe("bundled caption fonts", () => {
	it.each(Object.entries(CAPTION_FONT_SPECS))(
		"ships every file %s needs",
		(_, spec) => {
			const files = bundledFiles(spec);
			expect(files.length).toBeGreaterThan(0);
			expect(files.filter((file) => !existsSync(publicFont(file)))).toEqual([]);
		},
	);
});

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
