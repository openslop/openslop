import { describe, expect, it } from "vitest";
import { KNOWN_AGENT_LOGOS } from "../agent-logos";
import { connectOptions, isLocalUrl } from "../connect-options";

const URL_ = "https://app.openslop.ai/api/mcp";
const LOCAL = "http://localhost:3000/api/mcp";

const option = (id: string, url = URL_) => {
	const found = connectOptions(url).find((candidate) => candidate.id === id);
	if (!found) throw new Error(`no ${id} tab`);
	return found;
};

const query = (href: string) => href.slice(href.indexOf("?") + 1);

describe("connectOptions", () => {
	it("builds every command from the page's own origin", () => {
		for (const { copy } of connectOptions(LOCAL))
			expect(copy).toContain("http://localhost:3000/api/mcp");
	});

	it("has a tab for every agent onboarding advertises", () => {
		const brands = connectOptions(URL_).map(({ brand }) => brand);

		for (const { brand } of KNOWN_AGENT_LOGOS) expect(brands).toContain(brand);
	});

	it("gives Cursor its config to paste, and a link carrying the URL in base64", () => {
		const cursor = option("cursor");

		expect(JSON.parse(cursor.copy)).toEqual({
			mcpServers: { openslop: { url: URL_ } },
		});
		const params = new URLSearchParams(query(cursor.link?.href ?? ""));
		expect(params.get("name")).toBe("openslop");
		expect(JSON.parse(atob(params.get("config") ?? ""))).toEqual({ url: URL_ });
	});

	it("gives VS Code a link carrying the server as JSON", () => {
		const href = option("vscode").link?.href ?? "";

		expect(href.startsWith("vscode:mcp/install?")).toBe(true);
		expect(JSON.parse(decodeURIComponent(query(href)))).toEqual({
			name: "openslop",
			type: "http",
			url: URL_,
		});
	});

	it("fills in Claude's custom connector form, the URL encoded", () => {
		const params = new URLSearchParams(
			query(option("claude").link?.href ?? ""),
		);

		expect(params.get("connectorName")).toBe("openslop");
		expect(params.get("connectorUrl")).toBe(URL_);
	});

	it("leaves out the web apps, which can't reach a local URL", () => {
		const names = connectOptions(LOCAL).map(({ name }) => name);

		expect(names).not.toContain("Claude");
		expect(names).not.toContain("ChatGPT");
		expect(names).not.toContain("Grok");
		expect(names).toContain("Grok Build");
		expect(names).toContain("Claude Code");
	});
});

describe("isLocalUrl", () => {
	it.each([
		["http://localhost:3000/api/mcp", true],
		["http://127.0.0.1:3000/api/mcp", true],
		["http://[::1]:3000/api/mcp", true],
		["https://app.openslop.ai/api/mcp", false],
		["https://localhost.example.com/api/mcp", false],
	])("%s is local: %s", (url, local) => {
		expect(isLocalUrl(url)).toBe(local);
	});
});
