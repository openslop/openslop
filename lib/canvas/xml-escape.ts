// OSML is saved, so a quote or angle bracket a user types must survive a serialize/parse round trip.

const ESCAPES: Record<string, string> = {
	"&": "&amp;",
	"<": "&lt;",
	">": "&gt;",
	'"': "&quot;",
};

const UNESCAPES: Record<string, string> = {
	amp: "&",
	lt: "<",
	gt: ">",
	quot: '"',
	apos: "'",
};

export function escapeXml(value: string): string {
	return value.replace(/[&<>"]/g, (char) => ESCAPES[char] ?? char);
}

export function unescapeXml(value: string): string {
	return value.replace(
		/&(amp|lt|gt|quot|apos);/g,
		(entity, name: string) => UNESCAPES[name] ?? entity,
	);
}
