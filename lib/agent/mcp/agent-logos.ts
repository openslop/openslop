import { type Logo, logo } from "@/lib/logos";

/** First match wins, so names that contain another agent's word come first. */
const AGENT_LOGOS: [RegExp, Logo][] = [
	[/codex/i, logo("codex")],
	[/opencode/i, logo("opencode")],
	[/mastra/i, logo("mastracode")],
	[/copilot/i, logo("copilot")],
	[/antigravity/i, logo("antigravity")],
	[/claude/i, logo("claude")],
	[/cursor/i, logo("cursor")],
	[/chatgpt|openai/i, logo("openai")],
	[/gemini/i, logo("gemini")],
	[/visual studio code|vs ?code/i, logo("vscode")],
	[/windsurf/i, logo("windsurf")],
	[/\bzed\b/i, logo("zed")],
	[/\bamp\b/i, logo("amp")],
	[/devin/i, logo("devin")],
	[/droid|factory/i, logo("droid")],
	[/\bfx\b/i, logo("fx")],
	[/grok/i, logo("grok")],
	[/hermes/i, logo("hermes")],
	[/kimi/i, logo("kimi")],
	[/kiro/i, logo("kiro")],
	[/muse/i, logo("muse")],
	[/vibe|mistral/i, logo("vibe")],
	[/\bpi\b/i, logo("pi")],
];

/** The logo for an agent from the name it signed in with, if we know it. */
export const agentLogo = (name: string): Logo | undefined =>
	AGENT_LOGOS.find(([pattern]) => pattern.test(name))?.[1];
