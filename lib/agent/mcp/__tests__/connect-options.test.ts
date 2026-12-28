import { describe, expect, it } from "vitest";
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
	it("offers every agent, then the catch-alls", () => {
		expect(connectOptions(URL_).map(({ name }) => name)).toEqual([
			"Claude Code",
			"Codex",
			"Cursor",
			"Claude",
			"ChatGPT",
			"VS Code",
			"Gemini CLI",
			"Grok",
			"All coding agents",
			"Other tools",
		]);
	});

	it.each([
		[
			"claude-code",
			`claude mcp add --transport http --scope user openslop ${URL_}`,
		],
		["codex", `codex mcp add openslop --url ${URL_}`],
		["gemini", `gemini mcp add --transport http --scope user openslop ${URL_}`],
		["all", `npx add-mcp ${URL_} --name openslop -g`],
		["claude", URL_],
		["other", URL_],
	])("gives %s the command or URL to copy", (id, copy) => {
		expect(option(id).copy).toBe(copy);
	});

	it("builds every command from the page's own origin", () => {
		for (const { copy } of connectOptions(LOCAL))
			expect(copy).toContain("http://localhost:3000/api/mcp");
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
