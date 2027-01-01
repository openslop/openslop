/** A brand's logo, ours or a third party's, with a dark theme copy where the light one would vanish. */
export type Logo = { light: string; dark?: string };

/** Every brand in `public/logos/`, and whether it has a `-white` copy for dark mode. */
const HAS_WHITE_COPY = {
	amp: false,
	antigravity: false,
	cartesia: true,
	claude: false,
	codex: true,
	copilot: true,
	cursor: false,
	devin: true,
	droid: true,
	elevenlabs: false,
	fal: true,
	fx: true,
	gemini: false,
	google: false,
	grok: true,
	hermes: true,
	kimi: true,
	kiro: false,
	kling: true,
	mastracode: true,
	muse: true,
	openai: true,
	opencode: true,
	openrouter: true,
	pi: true,
	runware: false,
	vibe: false,
	vscode: false,
	windsurf: true,
	zed: true,
} as const;

export type Brand = keyof typeof HAS_WHITE_COPY;

export const logo = (brand: Brand): Logo => ({
	light: `/logos/${brand}.svg`,
	...(HAS_WHITE_COPY[brand] && { dark: `/logos/${brand}-white.svg` }),
});
