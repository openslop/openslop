const ANIMATION =
	"Best for animation and anything that isn't live action. Characters speak many languages.";

// From each model's page on fal.ai, which bills Seedance per token: width * height * 24 / 1024 a second.
export const FAL_VIDEO_MODELS = {
	"Seedance 2.6": {
		id: "bytedance/seedance-2.6",
		cost: "high",
		speed: "low",
		resolutions: ["720p", "1080p"],
		maxDurationSec: 30,
		description: ANIMATION,
		usdPerSec: { "720p": 0.505, "1080p": 1.244 },
	},
	"Seedance 2.6 Flash": {
		id: "bytedance/seedance-2.6/flash",
		cost: "high",
		speed: "medium",
		resolutions: ["720p", "1080p"],
		maxDurationSec: 30,
		description: ANIMATION,
		usdPerSec: { "720p": 0.203, "1080p": 0.408 },
	},
	"Kling 4.5 Preview": {
		id: "kling/v4.5-preview",
		cost: "high",
		speed: "low",
		resolutions: ["1080p"],
		maxDurationSec: 45,
		description:
			"Works for live action and animation. Longest videos. Characters keep their look, but not their voice.",
		usdPerSec: { "1080p": 0.246 },
	},
	"Kling 4 Omni": {
		id: "kling/v4",
		cost: "high",
		speed: "low",
		resolutions: ["720p", "1080p"],
		maxDurationSec: 30,
		description:
			"Works for live action and animation. Characters speak many languages.",
		usdPerSec: { "720p": 0.157, "1080p": 0.235 },
	},
} as const;
