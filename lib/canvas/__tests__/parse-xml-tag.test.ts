import { describe, expect, it } from "vitest";
import { parseXmlTag } from "../parse-xml-tag";

describe("parseXmlTag", () => {
	it("strips trailing slash from self-closing tags", () => {
		expect(parseXmlTag("image/")).toEqual({ tag: "image", attributes: {} });
	});

	it("preserves runs of whitespace and newlines inside attribute values", () => {
		expect(parseXmlTag('image prompt="a  b\nc"')).toEqual({
			tag: "image",
			attributes: { prompt: "a  b\nc" },
		});
	});

	it("parses attributes that follow a newline-separated value", () => {
		expect(
			parseXmlTag('image prompt="line one\nline two" style="noir"'),
		).toEqual({
			tag: "image",
			attributes: { prompt: "line one\nline two", style: "noir" },
		});
	});

	it("parses a long run of word characters in linear time", () => {
		const started = performance.now();
		expect(parseXmlTag("a".repeat(100_000)).attributes).toEqual({});
		expect(performance.now() - started).toBeLessThan(500);
	});

	it("keeps a `tag` attribute separate from the tag name", () => {
		expect(parseXmlTag('image tag="hero"')).toEqual({
			tag: "image",
			attributes: { tag: "hero" },
		});
	});
});
