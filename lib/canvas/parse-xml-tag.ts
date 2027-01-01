import { unescapeXml } from "./xml-escape";

/** An OSML open tag split into its name and its attributes. */
type XmlTag = {
	tag: string;
	attributes: Record<string, string>;
};

const ATTRIBUTE_PATTERN = /\b(\w+)="([^"]*)"/g;

export function parseXmlTag(tagString: string): XmlTag {
	const attributes = Object.fromEntries(
		Array.from(tagString.matchAll(ATTRIBUTE_PATTERN), ([, key, value]) => [
			key,
			unescapeXml(value),
		]),
	);
	const [rawTag] = tagString.split(/\s/, 1);
	return { tag: rawTag.replace(/\/$/, ""), attributes };
}
