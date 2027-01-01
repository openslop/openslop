/** The Scale plan is $299 for 9,000 generations. */
const USD_PER_RUN = 299 / 9000;

export const ELEVENLABS_SFX_MODELS = {
	"Eleven Text to Sound v3": {
		id: "eleven_text_to_sound_v3",
		cost: "low",
		speed: "high",
		description:
			"Best for sound effects and ambience described in words, even prompts with several parts.",
		usdPerRun: USD_PER_RUN,
	},
} as const;
