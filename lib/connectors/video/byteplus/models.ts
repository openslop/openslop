const ANIMATION =
	"Best for animation and anything that isn't live action. Characters speak many languages.";

export const BYTEPLUS_VIDEO_MODELS = {
	"Seedance 2.5": {
		id: "dreamina-seedance-2-5-260628",
		cost: "high",
		speed: "low",
		resolutions: ["720p", "1080p"],
		maxDurationSec: 30,
		description: ANIMATION,
	},
	"Seedance 2.5 Flash": {
		id: "dreamina-seedance-2-5-flash-261115",
		cost: "medium",
		speed: "medium",
		resolutions: ["720p"],
		maxDurationSec: 30,
		description: ANIMATION,
	},
} as const;
