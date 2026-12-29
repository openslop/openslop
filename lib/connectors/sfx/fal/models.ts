export const FAL_SFX_MODELS = {
	"Eleven Text to Sound v3": {
		id: "elevenlabs/sound-effects/v3",
		cost: "medium",
		speed: "high",
		maxDurationSec: 30,
		description:
			"Sound effects and ambience described in words, up to 30 seconds.",
	},
	"MMAudio v2": {
		id: "fal-ai/mmaudio-v2/text-to-audio",
		cost: "low",
		speed: "high",
		maxDurationSec: 30,
		description: "Quick, cheap sound effects, up to 30 seconds.",
	},
	"Mirelo SFX 2.0": {
		id: "mirelo-ai/sfx2.0/text-to-audio",
		cost: "high",
		speed: "medium",
		maxDurationSec: 600,
		description: "Sound effects and ambience, up to ten minutes.",
	},
	"Stable Audio 3 Small SFX": {
		id: "fal-ai/stable-audio-3/small/sfx/text-to-audio",
		cost: "medium",
		speed: "high",
		maxDurationSec: 120,
		description:
			"Stability AI's sound effects, up to two minutes, at one price per clip.",
	},
} as const;
