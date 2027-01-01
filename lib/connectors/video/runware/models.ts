const ANIMATION =
	"Best for animation and anything that isn't live action. Characters speak many languages.";

const ANY_STYLE =
	"Works for live action and animation. Characters speak many languages.";

const LIVE_ACTION =
	"Best for live action. Characters can only speak English, Chinese, Japanese, Korean or Spanish.";

// From each model's page on runware.ai, with the sound we ask for.
export const RUNWARE_VIDEO_MODELS = {
	"Seedance 2.6": {
		id: "bytedance:seedance@2.6",
		cost: "high",
		speed: "low",
		resolutions: ["720p", "1080p"],
		maxDurationSec: 30,
		description: ANIMATION,
		usdPerSec: { "720p": 0.255, "1080p": 0.627 },
	},
	"Seedance 2.6 Flash": {
		id: "bytedance:seedance@2.6-flash",
		cost: "high",
		speed: "medium",
		resolutions: ["720p", "1080p"],
		maxDurationSec: 30,
		description: ANIMATION,
		usdPerSec: { "720p": 0.102, "1080p": 0.206 },
	},
	"Kling 3 Omni": {
		id: "klingai:kling-video@o3-standard",
		cost: "high",
		speed: "low",
		resolutions: ["720p"],
		maxDurationSec: 15,
		description: LIVE_ACTION,
		usdPerSec: { "720p": 0.112 },
	},
	"Kling 3 Omni Pro": {
		id: "klingai:kling-video@o3-pro",
		cost: "high",
		speed: "low",
		resolutions: ["1080p"],
		maxDurationSec: 15,
		description: LIVE_ACTION,
		usdPerSec: { "1080p": 0.14 },
	},
	"Kling 4 Omni": {
		id: "klingai:kling-video@4.0",
		cost: "high",
		speed: "low",
		resolutions: ["720p", "1080p"],
		maxDurationSec: 30,
		description: ANY_STYLE,
		usdPerSec: { "720p": 0.157, "1080p": 0.235 },
	},
	"Kling 4.5 Preview": {
		id: "klingai:kling-video@4.5-preview",
		cost: "high",
		speed: "low",
		resolutions: ["1080p"],
		maxDurationSec: 45,
		description:
			"Longest videos, from text or a start frame. Doesn't use character pictures, reference images or voices.",
		usdPerSec: { "1080p": 0.246 },
	},
} as const;
