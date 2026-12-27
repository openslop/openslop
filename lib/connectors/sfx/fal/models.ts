export const FAL_SFX_MODELS = {
	"Eleven Text to Sound v3": {
		id: "elevenlabs/sound-effects/v3",
		cost: "medium",
		speed: "high",
		description:
			"Sound effects and ambience described in words, up to 30 seconds.",
	},
	"MMAudio v2": {
		id: "fal-ai/mmaudio-v2/text-to-audio",
		cost: "low",
		speed: "high",
		description: "Quick, cheap sound effects, eight seconds long.",
	},
	"Mirelo SFX 2.0": {
		id: "mirelo-ai/sfx2.0/text-to-audio",
		cost: "high",
		speed: "medium",
		description: "Sound effects and ambience, thirty seconds long.",
	},
	"Stable Audio 3 Small SFX": {
		id: "fal-ai/stable-audio-3/small/sfx/text-to-audio",
		cost: "medium",
		speed: "high",
		description:
			"Stability AI's sound effects, thirty seconds long, at one price per clip.",
	},
} as const;
