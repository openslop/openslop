const DESCRIPTION =
	"Full tracks in any genre, instrumental or with vocals in English, Spanish, German, Japanese and more.";

export const ELEVENLABS_MUSIC_MODELS = {
	"Eleven Music v2.5": {
		id: "music_v2_5",
		cost: "medium",
		speed: "medium",
		description: DESCRIPTION,
	},
	"Eleven Music v1": {
		id: "music_v2_5",
		cost: "medium",
		speed: "medium",
		description: DESCRIPTION,
		replacedBy: "Eleven Music v2.5",
	},
} as const;
