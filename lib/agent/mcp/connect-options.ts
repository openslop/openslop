import type { Brand } from "@/lib/logos";

/** One way to add OpenSlop to an agent: what to copy, where a link takes the user, and what they do next. */
export type ConnectOption = {
	id: string;
	name: string;
	/** Left out for the catch-all tabs, which aren't one vendor's. */
	brand?: Brand;
	label: "Terminal" | "Server URL" | "JSON" | `${string}.json`;
	copy: string;
	link?: { label: string; href: string };
	/** What to do after copying, with `code` in backticks. */
	next: string;
	/** Connects from the vendor's own servers, so it can't reach a local URL. */
	webApp?: true;
};

const SERVER = "openslop";

/** A web app can't reach these, so it's only offered a public address. */
export const isLocalUrl = (url: string) =>
	/^https?:\/\/(localhost|127\.0\.0\.1|\[::1\])(?=[:/]|$)/i.test(url);

/** Every agent's tab, built from `url`, the MCP endpoint on the page's own origin. */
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
				href: `cursor://anysphere.cursor-deeplink/mcp/install?name=${SERVER}&config=${encodeURIComponent(btoa(JSON.stringify({ url })))}`,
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
			next: "The link fills in the form. Add it, then press Connect. It works in Claude Desktop too.",
			webApp: true,
		},
		{
			id: "chatgpt",
			name: "ChatGPT",
			brand: "openai",
			label: "Server URL",
			copy: url,
			link: { label: "Open ChatGPT", href: "https://chatgpt.com/plugins" },
			next: "Press +, then Add custom MCP server, paste the URL and pick OAuth. Custom servers need ChatGPT Business, Enterprise or Edu.",
			webApp: true,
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
			id: "copilot",
			name: "GitHub Copilot",
			brand: "copilot",
			label: "Terminal",
			copy: `copilot mcp add --transport http ${SERVER} ${url}`,
			next: `Run \`/mcp auth ${SERVER}\` in Copilot CLI and sign in.`,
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
			id: "antigravity",
			name: "Antigravity",
			brand: "antigravity",
			label: "Terminal",
			copy: `agy mcp add --type http ${SERVER} ${url}`,
			next: `Run \`/mcp\` in Antigravity CLI, pick ${SERVER}, then Authenticate.`,
		},
		{
			id: "opencode",
			name: "OpenCode",
			brand: "opencode",
			label: "Terminal",
			copy: `opencode mcp add ${SERVER} --url ${url}`,
			next: `Run \`opencode mcp auth ${SERVER}\` and sign in.`,
		},
		{
			id: "windsurf",
			name: "Windsurf",
			brand: "windsurf",
			label: "mcp_config.json",
			copy: JSON.stringify({ mcpServers: { [SERVER]: { serverUrl: url } } }),
			next: "Add this to `~/.config/devin/mcp_config.json` (on Windows, `%APPDATA%/devin/mcp_config.json`), then open Customize > MCPs and sign in.",
		},
		{
			id: "devin",
			name: "Devin",
			brand: "devin",
			label: "Terminal",
			copy: `devin mcp add -s user ${SERVER} ${url}`,
			next: `Sign in when your browser opens, or run \`devin mcp login ${SERVER}\`.`,
		},
		{
			id: "amp",
			name: "Amp",
			brand: "amp",
			label: "Terminal",
			copy: `amp mcp add ${SERVER} ${url}`,
			next: "Start `amp` and sign in when your browser opens.",
		},
		{
			id: "droid",
			name: "Droid",
			brand: "droid",
			label: "Terminal",
			copy: `droid mcp add ${SERVER} ${url} --type http`,
			next: `Run \`droid mcp auth ${SERVER}\` and sign in.`,
		},
		{
			id: "zed",
			name: "Zed",
			brand: "zed",
			label: "JSON",
			copy: JSON.stringify({ [SERVER]: { url } }),
			next: "In Zed, open Settings > AI > MCP Servers, press Add Server, then Add Remote Server. Paste this and sign in.",
		},
		{
			id: "kiro",
			name: "Kiro",
			brand: "kiro",
			label: "Terminal",
			copy: `kiro-cli mcp add --name ${SERVER} --url ${url} --scope global`,
			next: "Start `kiro-cli` and sign in when your browser opens.",
		},
		{
			id: "grok-build",
			name: "Grok Build",
			brand: "grok",
			label: "Terminal",
			copy: `grok mcp add --transport http ${SERVER} ${url}`,
			next: `Run \`grok mcp login ${SERVER}\` and sign in.`,
		},
		{
			id: "grok",
			name: "Grok",
			brand: "grok",
			label: "Server URL",
			copy: url,
			link: { label: "Open Grok", href: "https://grok.com/connectors" },
			next: "Press New Connector, then Custom, and paste the URL.",
			webApp: true,
		},
		{
			id: "kimi",
			name: "Kimi Code",
			brand: "kimi",
			label: "mcp.json",
			copy: JSON.stringify({ mcpServers: { [SERVER]: { url } } }),
			next: `Add this to \`~/.kimi-code/mcp.json\`, then run \`/mcp-config login ${SERVER}\` in Kimi Code.`,
		},
		{
			id: "vibe",
			name: "Mistral Vibe",
			brand: "vibe",
			label: "Terminal",
			copy: `vibe mcp add ${SERVER} --url ${url}`,
			next: `Sign in when your browser opens, or run \`/mcp login ${SERVER}\` in Vibe.`,
		},
		{
			id: "pi",
			name: "Pi",
			brand: "pi",
			label: "Terminal",
			copy: `pi mcp add ${SERVER} --url ${url}`,
			next: `Run \`pi mcp login ${SERVER}\` and sign in. Needs Pi 0.99 or later.`,
		},
		{
			id: "oh-my-pi",
			name: "Oh My Pi",
			brand: "pi",
			label: "mcp.json",
			copy: JSON.stringify({ mcpServers: { [SERVER]: { type: "http", url } } }),
			next: `Add this to \`~/.omp/agent/mcp.json\`, then run \`/mcp reauth ${SERVER}\` in Oh My Pi.`,
		},
		{
			id: "hermes",
			name: "Hermes",
			brand: "hermes",
			label: "Terminal",
			copy: `hermes mcp add ${SERVER} --url ${url} --auth oauth`,
			next: `Sign in when your browser opens, or run \`hermes mcp login ${SERVER}\`.`,
		},
		{
			id: "fx",
			name: "fx",
			brand: "fx",
			label: "Terminal",
			copy: `fx mcp add ${SERVER} ${url}`,
			next: `Sign in when your browser opens, or run \`fx mcp login ${SERVER}\`.`,
		},
		{
			id: "muse",
			name: "Muse Code",
			brand: "muse",
			label: "Terminal",
			copy: `muse mcp add ${SERVER} --url ${url}`,
			next: `Run \`muse mcp login ${SERVER}\` and sign in.`,
		},
		{
			id: "mastracode",
			name: "Mastra Code",
			brand: "mastracode",
			label: "mcp.json",
			copy: JSON.stringify({ mcpServers: { [SERVER]: { url } } }),
			next: `Add this to \`~/.mastracode/mcp.json\`, run \`/mcp\` in Mastra Code, pick ${SERVER}, then Authenticate.`,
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
	return isLocalUrl(url) ? options.filter(({ webApp }) => !webApp) : options;
}
