// Prices from each model's page on fal.ai. The rest bill by the length the model picks.
export const FAL_MUSIC_MODELS = {
	"Eleven Music v2.5": {
		id: "elevenlabs/music/v2.5",
		cost: "high",
		speed: "medium",
		description:
			"Full tracks up to ten minutes in any genre, instrumental or with vocals in many languages.",
	},
	"Lyria 3.5": {
		id: "google/lyria-3.5",
		cost: "low",
		speed: "medium",
		description:
			"Google's full-length songs with precise tempo and structure. Sings in eight languages.",
		usdPerRun: 0.1,
	},
	"MiniMax Music 3": {
		id: "minimax/music-3",
		cost: "low",
		speed: "medium",
		takesLyrics: true,
		description:
			"Songs up to five minutes that sing exactly the lyrics you write, or instrumentals.",
	},
	"Mureka 9.5": {
		id: "mureka/v9.5",
		cost: "medium",
		speed: "medium",
		takesLyrics: true,
		description: "Complete songs from your lyrics, and instrumental tracks.",
		usdPerRun: 0.15,
	},
} as const;
