import type { Brand } from "@/lib/logos";

/** One way to add OpenSlop to an agent: what to copy, where a link takes the user, and what they do next. */
export type ConnectOption = {
	id: string;
	name: string;
	/** Left out for the catch-all tabs, which aren't one vendor's. */
	brand?: Brand;
	label: "Terminal" | "Server URL" | "mcp.json";
	copy: string;
	link?: { label: string; href: string };
	/** What to do after copying, with `code` in backticks. */
	next: string;
	/** Connects from the vendor's own servers, so it can't reach a local URL. */
	hosted?: true;
};

const SERVER = "openslop";

const base64 = (text: string) =>
	btoa(String.fromCharCode(...new TextEncoder().encode(text)));

/** A web app can't reach these, so it's only offered a public address. */
export const isLocalUrl = (url: string) =>
	/^https?:\/\/(localhost|127\.0\.0\.1|\[::1\])(?=[:/]|$)/i.test(url);

/** Every agent's tab, built from `url`, the MCP endpoint on the page's own origin. Sources in #1921. */
export function connectOptions(url: string): ConnectOption[] {
	const options: ConnectOption[] = [
		{
			id: "claude-code",
			name: "Claude Code",
			brand: "claude",
			label: "Terminal",
			copy: `claude mcp add --transport http --scope user ${SERVER} ${url}`,
			next: "Run `/mcp` in Claude Code and sign in.",
		},
		{
			id: "codex",
			name: "Codex",
			brand: "codex",
			label: "Terminal",
			copy: `codex mcp add ${SERVER} --url ${url}`,
			next: `Run \`codex mcp login ${SERVER}\` if it doesn't ask you to sign in.`,
		},
		{
			id: "cursor",
			name: "Cursor",
			brand: "cursor",
			label: "mcp.json",
			copy: JSON.stringify({ mcpServers: { [SERVER]: { url } } }),
			link: {
				label: "Open in Cursor",
				href: `cursor://anysphere.cursor-deeplink/mcp/install?name=${SERVER}&config=${encodeURIComponent(base64(JSON.stringify({ url })))}`,
			},
			next: "Use the link, or add this to `~/.cursor/mcp.json`, then sign in.",
		},
		{
			id: "claude",
			name: "Claude",
			brand: "claude",
			label: "Server URL",
			copy: url,
			link: {
				label: "Open Claude",
				href: `https://claude.ai/customize/connectors?modal=add-custom-connector&connectorName=${SERVER}&connectorUrl=${encodeURIComponent(url)}`,
			},
			next: "The link fills in the form. Add it, then press Connect.",
			hosted: true,
		},
		{
			id: "chatgpt",
			name: "ChatGPT",
			brand: "openai",
			label: "Server URL",
			copy: url,
			link: { label: "Open ChatGPT", href: "https://chatgpt.com/plugins" },
			next: "Press +, then Add custom MCP server, paste the URL and pick OAuth. Custom servers need ChatGPT Business, Enterprise or Edu.",
			hosted: true,
		},
		{
			id: "vscode",
			name: "VS Code",
			brand: "vscode",
			label: "Server URL",
			copy: url,
			link: {
				label: "Open in VS Code",
				href: `vscode:mcp/install?${encodeURIComponent(JSON.stringify({ name: SERVER, type: "http", url }))}`,
			},
			next: "Use the link, then sign in when asked.",
		},
		{
			id: "gemini",
			name: "Gemini CLI",
			brand: "gemini",
			label: "Terminal",
			copy: `gemini mcp add --transport http --scope user ${SERVER} ${url}`,
			next: `Run \`/mcp auth ${SERVER}\` if it doesn't ask you to sign in.`,
		},
		{
			id: "grok",
			name: "Grok",
			brand: "grok",
			label: "Server URL",
			copy: url,
			link: { label: "Open Grok", href: "https://grok.com/connectors" },
			next: "Press New Connector, then Custom, and paste the URL.",
			hosted: true,
		},
		{
			id: "all",
			name: "All coding agents",
			label: "Terminal",
			copy: `npx add-mcp ${url} --name ${SERVER} -g`,
			next: "Pick your agents, then sign in to OpenSlop in each one.",
		},
		{
			id: "other",
			name: "Other tools",
			label: "Server URL",
			copy: url,
			next: "Add it as a remote (streamable HTTP) MCP server and sign in.",
		},
	];
	return isLocalUrl(url) ? options.filter(({ hosted }) => !hosted) : options;
}
