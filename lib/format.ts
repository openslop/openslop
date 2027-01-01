/** For text identified by both ends, e.g. an art style: medium first, palette last. */
export function truncateMiddle(text: string, maxLength: number): string {
	if (text.length <= maxLength) return text;
	const kept = maxLength - 1;
	const headLength = Math.ceil(kept / 2);
	const head = text.slice(0, headLength);
	const tail = text.slice(text.length - (kept - headLength));
	// Both sides fall back to the raw cut, so unbroken text still shortens.
	const headBreak = head.lastIndexOf(" ");
	const tailBreak = tail.indexOf(" ");
	return [
		(headBreak > 0 ? head.slice(0, headBreak) : head).trimEnd(),
		tailBreak >= 0 ? tail.slice(tailBreak) : tail,
	].join("…");
}

const conjunctionList = new Intl.ListFormat("en", { type: "conjunction" });

/** "a, b, and c". */
export const conjunction = (items: readonly string[]): string =>
	conjunctionList.format(items);

const disjunctionList = new Intl.ListFormat("en", { type: "disjunction" });

/** "a, b, or c". */
export const disjunction = (items: readonly string[]): string =>
	disjunctionList.format(items);

/** How many items are named before the rest are counted off. */
const MAX_NAMED = 3;

/** "a, b, c, and 2 more". */
export function namedList(items: readonly string[]): string {
	const named = items.slice(0, MAX_NAMED);
	const rest = items.length - named.length;
	if (rest > 0) named.push(`${rest} more`);
	return conjunction(named);
}

export function plural(count: number, noun: string): string {
	return count === 1 ? noun : `${noun}s`;
}

export const seconds = (value: number) => `${value.toFixed(2)}s`;

const USD = new Intl.NumberFormat("en-US", {
	style: "currency",
	currency: "USD",
	maximumSignificantDigits: 2,
	roundingPriority: "morePrecision",
});

export const formatCost = (usd: number): string =>
	usd === 0 ? "Free" : USD.format(usd);

export function formatBytes(bytes: number): string {
	if (bytes < 1024) return `${bytes} B`;
	const kb = bytes / 1024;
	if (kb < 1024) return `${kb.toFixed(1)} KB`;
	const mb = kb / 1024;
	if (mb < 1024) return `${mb.toFixed(1)} MB`;
	return `${(mb / 1024).toFixed(1)} GB`;
}

const DATE_TIME = new Intl.DateTimeFormat(undefined, {
	month: "short",
	day: "numeric",
	hour: "numeric",
	minute: "2-digit",
});

const DATE = new Intl.DateTimeFormat(undefined, {
	day: "numeric",
	month: "short",
	year: "numeric",
});

export function formatDate(iso: string): string {
	return DATE.format(new Date(iso));
}

export function formatDateTime(iso: string): string {
	return DATE_TIME.format(new Date(iso));
}

export function relativeTime(iso: string): string {
	const elapsedMs = Date.now() - new Date(iso).getTime();
	const minutes = Math.floor(elapsedMs / 60_000);
	if (minutes < 1) return "now";
	if (minutes < 60) return `${minutes}m ago`;
	const hours = Math.floor(minutes / 60);
	if (hours < 24) return `${hours}h ago`;
	const days = Math.floor(hours / 24);
	if (days < 30) return `${days}d ago`;
	return new Date(iso).toLocaleDateString("en-US", { timeZone: "UTC" });
}
