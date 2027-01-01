import { beforeEach, describe, expect, it, vi } from "vitest";
import { formatCost, relativeTime, truncateMiddle } from "../format";

describe("truncateMiddle", () => {
	it("leaves text that already fits", () => {
		expect(truncateMiddle("Oil painting", 20)).toBe("Oil painting");
	});

	it("leaves text of exactly the maximum length", () => {
		expect(truncateMiddle("abcde", 5)).toBe("abcde");
	});

	it("keeps whole words on both sides of the ellipsis", () => {
		expect(truncateMiddle("Anime illustration, vivid palette", 20)).toBe(
			"Anime… palette",
		);
	});

	it("still shortens text with no word breaks", () => {
		expect(truncateMiddle("a".repeat(40), 11)).toBe(
			`${"a".repeat(5)}…${"a".repeat(5)}`,
		);
	});
});

describe("formatCost", () => {
	it.each([
		[0.04, "$0.04"],
		[1.2, "$1.20"],
		[1.2345, "$1.23"],
		[0.0035, "$0.0035"],
		[0.000123, "$0.00012"],
		[0, "Free"],
	])("formats %s as %s", (usd, text) => {
		expect(formatCost(usd)).toBe(text);
	});
});

describe("relativeTime", () => {
	beforeEach(() => {
		vi.useFakeTimers();
		vi.setSystemTime(new Date("2026-06-12T12:00:00Z"));
	});

	const ago = (ms: number) => new Date(Date.now() - ms).toISOString();

	it('returns "now" under a minute', () => {
		expect(relativeTime(ago(30_000))).toBe("now");
	});

	it("returns minutes, hours, and days", () => {
		expect(relativeTime(ago(5 * 60_000))).toBe("5m ago");
		expect(relativeTime(ago(3 * 3_600_000))).toBe("3h ago");
		expect(relativeTime(ago(10 * 86_400_000))).toBe("10d ago");
	});

	it("falls back to a fixed en-US/UTC date past 30 days", () => {
		// 31 days before the mocked now (2026-06-12) lands on 2026-05-12 UTC.
		expect(relativeTime("2026-05-12T12:00:00Z")).toBe("5/12/2026");
	});
});
