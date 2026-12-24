import { describe, expect, it } from "vitest";
import { imageUrlOrDataUri, rowId } from "../request-schema-fields";

describe("rowId", () => {
	it("takes any id Postgres stores, not only RFC uuids", () => {
		expect(rowId.parse("aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa")).toBe(
			"aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa",
		);
	});

	it.each(["", "not-a-uuid", "aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaa"])(
		"rejects %o",
		(id) => {
			expect(rowId.safeParse(id).success).toBe(false);
		},
	);
});

describe("imageUrlOrDataUri", () => {
	it.each([
		"https://example.com/a.png",
		"HTTP://example.com/a.png",
		"data:image/png;base64,AAAA",
		"data:IMAGE/SVG+XML;base64,AAAA",
	])("takes %o", (image) => {
		expect(imageUrlOrDataUri.safeParse(image).success).toBe(true);
	});

	it.each([
		"",
		"ftp://example.com/a.png",
		"/local/a.png",
		"data:text/html;base64,AAAA",
		"data:image/png;base64,",
		"data:image/png,AAAA",
	])("refuses %o", (image) => {
		expect(imageUrlOrDataUri.safeParse(image).success).toBe(false);
	});
});
