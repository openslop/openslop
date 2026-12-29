export const FAL_VIDEO_MODELS = {
	"Seedance 2.5": {
		id: "bytedance/seedance-2.5",
		cost: "high",
		speed: "low",
		resolutions: ["720p", "1080p"],
		maxReferenceImages: 30,
		minDurationSec: 4,
		maxDurationSec: 30,
		description:
			"Best for animation and anything that isn't live action. Characters speak many languages.",
	},
	"Kling 4 Omni": {
		id: "kling/v4",
		cost: "high",
		speed: "low",
		resolutions: ["720p", "1080p"],
		maxReferenceImages: 10,
		minDurationSec: 3,
		maxDurationSec: 30,
		description:
			"Works for live action and animation. Characters speak many languages.",
	},
} as const;
