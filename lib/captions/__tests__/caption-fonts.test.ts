import { describe, expect, it } from "vitest";
import { BLOB_BASE_URL } from "@/lib/blob";
import {
	captionFontLabel,
	captionFontStack,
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
