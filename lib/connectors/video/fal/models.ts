// From each model's page on fal.ai, which bills Seedance per token and quotes this per second.
export const FAL_VIDEO_MODELS = {
	"Seedance 2.5": {
		id: "bytedance/seedance-2.5",
		cost: "high",
		speed: "low",
		resolutions: ["720p", "1080p"],
		maxDurationSec: 30,
		description:
			"Best for animation and anything that isn't live action. Characters speak many languages.",
		usdPerSec: { "720p": 0.473, "1080p": 1.164 },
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
