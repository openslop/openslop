import { type Brand, type Logo, logo } from "@/lib/logos";

/** First match wins, so names that contain another agent's word come first. */
const AGENT_BRANDS: [RegExp, Brand][] = [
	[/codex/i, "codex"],
	[/opencode/i, "opencode"],
	[/mastra/i, "mastracode"],
	[/copilot/i, "copilot"],
	[/antigravity/i, "antigravity"],
	[/claude/i, "claude"],
	[/cursor/i, "cursor"],
	[/chatgpt|openai/i, "openai"],
	[/gemini/i, "gemini"],
	[/visual studio code|vs ?code/i, "vscode"],
	[/windsurf/i, "windsurf"],
	[/\bzed\b/i, "zed"],
	[/\bamp\b/i, "amp"],
	[/devin/i, "devin"],
	[/droid|factory/i, "droid"],
	[/\bfx\b/i, "fx"],
	[/grok/i, "grok"],
	[/hermes/i, "hermes"],
	[/kimi/i, "kimi"],
	[/kiro/i, "kiro"],
	[/muse/i, "muse"],
	[/vibe|mistral/i, "vibe"],
	[/\bpi\b/i, "pi"],
];

/** How many agents we know by name, each of which can run OpenSlop over MCP. */
export const KNOWN_AGENT_COUNT = AGENT_BRANDS.length;

/** Every known agent's logo, for showcasing MCP compatibility. */
export const KNOWN_AGENT_LOGOS: { brand: Brand; logo: Logo }[] =
	AGENT_BRANDS.map(([, brand]) => ({ brand, logo: logo(brand) }));

/** The logo for an agent from the name it signed in with, if we know it. */
export const agentLogo = (name: string): Logo | undefined => {
	const brand = AGENT_BRANDS.find(([pattern]) => pattern.test(name))?.[1];
	return brand && logo(brand);
};
