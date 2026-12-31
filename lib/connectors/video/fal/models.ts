const ANIMATION =
	"Best for animation and anything that isn't live action. Characters speak many languages.";

export const FAL_VIDEO_MODELS = {
	"Seedance 2.6": {
		id: "bytedance/seedance-2.6",
		cost: "high",
		speed: "low",
		resolutions: ["720p", "1080p"],
		maxReferenceImages: 30,
		minDurationSec: 4,
		maxDurationSec: 30,
		description: ANIMATION,
	},
	"Seedance 2.6 Flash": {
		id: "bytedance/seedance-2.6/flash",
		cost: "high",
		speed: "medium",
		resolutions: ["720p", "1080p"],
		maxReferenceImages: 10,
		minDurationSec: 4,
		maxDurationSec: 30,
		description: ANIMATION,
	},
	"Kling 4.5 Preview": {
		id: "kling/v4.5-preview",
		cost: "high",
		speed: "low",
		resolutions: ["1080p"],
		maxReferenceImages: 9,
		minDurationSec: 3,
		maxDurationSec: 45,
		description:
			"Works for live action and animation. Longest videos. Characters keep their look, but not their voice.",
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
