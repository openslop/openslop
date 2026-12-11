import { hasRemoteMatch } from "next/dist/shared/lib/match-remote-pattern";
import { getPathMatch } from "next/dist/shared/lib/router/utils/path-match";
import { describe, expect, it } from "vitest";
import { BLOB_BASE_URL } from "@/lib/blob";
import loadConfig from "../next.config";

async function optimizes(url: string): Promise<boolean> {
	const { images } = await loadConfig();
	return hasRemoteMatch(
		images?.domains ?? [],
		images?.remotePatterns ?? [],
		new URL(url),
	);
}

describe("image optimizer", () => {
	it("optimizes files in our store", async () => {
		expect(await optimizes(`${BLOB_BASE_URL}/assets/a.png`)).toBe(true);
	});

	it("refuses any other host, so no one spends our transforms on it", async () => {
		expect(await optimizes("https://picsum.photos/seed/any/3840/3840")).toBe(
			false,
		);
	});
});

async function headersOn(path: string): Promise<Headers> {
	const routes = (await (await loadConfig()).headers?.()) ?? [];
	return new Headers(
		routes
			.filter((route) => getPathMatch(route.source)(path))
			.flatMap((route) =>
				route.headers.map(({ key, value }): [string, string] => [key, value]),
			),
	);
}

describe("response headers", () => {
	it("keeps other sites from framing a page, so the agent consent page can't be clickjacked", async () => {
		expect((await headersOn("/oauth/consent")).get("X-Frame-Options")).toMatch(
			/^(DENY|SAMEORIGIN)$/,
		);
	});
});
