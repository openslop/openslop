import { describe, expect, it } from "vitest";
import { agentLogo } from "../agent-logos";

describe("agentLogo", () => {
	it.each([
		["Claude Code (openslop)", "/logos/claude.svg"],
		["Codex", "/logos/codex.svg"],
		["OpenCode", "/logos/opencode.svg"],
		["Mastra Code", "/logos/mastracode.svg"],
		["Visual Studio Code", "/logos/vscode.svg"],
		["ChatGPT", "/logos/openai.svg"],
		["Oh My Pi", "/logos/pi.svg"],
	])("knows %s", (name, light) => {
		expect(agentLogo(name)?.light).toBe(light);
	});

	it("pairs a dark logo only where one exists", () => {
		expect(agentLogo("Codex")?.dark).toBe("/logos/codex-white.svg");
		expect(agentLogo("Cursor")?.dark).toBeUndefined();
	});

	it("leaves unknown agents without a logo", () => {
		expect(agentLogo("Example Agent")).toBeUndefined();
	});
});
