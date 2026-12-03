import { type Logo, logo } from "@/lib/logos";

/** First match wins, so names that contain another agent's word come first. */
const AGENT_LOGOS: [RegExp, Logo][] = [
	[/codex/i, logo("codex", { dark: true })],
	[/opencode/i, logo("opencode", { dark: true })],
	[/mastra/i, logo("mastracode", { dark: true })],
	[/copilot/i, logo("copilot", { dark: true })],
	[/antigravity/i, logo("antigravity")],
	[/claude/i, logo("claude")],
	[/cursor/i, logo("cursor")],
	[/chatgpt|openai/i, logo("openai", { dark: true })],
	[/gemini/i, logo("gemini")],
	[/visual studio code|vs ?code/i, logo("vscode")],
	[/windsurf/i, logo("windsurf", { dark: true })],
	[/\bzed\b/i, logo("zed", { dark: true })],
	[/\bamp\b/i, logo("amp")],
	[/devin/i, logo("devin", { dark: true })],
	[/droid|factory/i, logo("droid", { dark: true })],
	[/\bfx\b/i, logo("fx", { dark: true })],
	[/grok/i, logo("grok", { dark: true })],
	[/hermes/i, logo("hermes", { dark: true })],
	[/kimi/i, logo("kimi", { dark: true })],
	[/kiro/i, logo("kiro")],
	[/muse/i, logo("muse", { dark: true })],
	[/vibe|mistral/i, logo("vibe")],
	[/\bpi\b/i, logo("pi", { dark: true })],
];

/** The logo for an agent from the name it signed in with, if we know it. */
export const agentLogo = (name: string): Logo | undefined =>
	AGENT_LOGOS.find(([pattern]) => pattern.test(name))?.[1];
