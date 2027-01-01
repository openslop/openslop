/** Cartesia reports no per-request cost; the Scale plan is $299 for 8M characters. */
const USD_PER_CHARACTER = 299 / 8_000_000;

export const CARTESIA_TTS_MODELS = {
	"Sonic 3.6": {
		id: "sonic-3.6",
		cost: "low",
		speed: "high",
		description: "Natural, expressive speech in 44 languages.",
		usdPerCharacter: USD_PER_CHARACTER,
	},
} as const;
