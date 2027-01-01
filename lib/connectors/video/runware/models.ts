const ANIMATION =
	"Best for animation and anything that isn't live action. Characters speak many languages.";

const ANY_STYLE =
	"Works for live action and animation. Characters speak many languages.";

const LIVE_ACTION =
	"Best for live action. Characters can only speak English, Chinese, Japanese, Korean or Spanish.";

export const RUNWARE_VIDEO_MODELS = {
	"Seedance 2.6": {
		id: "bytedance:seedance@2.6",
		cost: "high",
		speed: "low",
		resolutions: ["720p", "1080p"],
		maxReferenceImages: 30,
		minDurationSec: 4,
		maxDurationSec: 30,
		description: ANIMATION,
	},
	"Seedance 2.6 Flash": {
		id: "bytedance:seedance@2.6-flash",
		cost: "high",
		speed: "medium",
		resolutions: ["720p", "1080p"],
		maxReferenceImages: 10,
		minDurationSec: 4,
		maxDurationSec: 30,
		description: ANIMATION,
	},
	"Kling 3 Omni": {
		id: "klingai:kling-video@o3-standard",
		cost: "high",
		speed: "low",
		resolutions: ["720p"],
		maxReferenceImages: 7,
		minDurationSec: 3,
		maxDurationSec: 15,
		description: LIVE_ACTION,
	},
	"Kling 3 Omni Pro": {
		id: "klingai:kling-video@o3-pro",
		cost: "high",
		speed: "low",
		resolutions: ["1080p"],
		maxReferenceImages: 7,
		minDurationSec: 3,
		maxDurationSec: 15,
		description: LIVE_ACTION,
	},
	"Kling 4 Omni": {
		id: "klingai:kling-video@4.0",
		cost: "high",
		speed: "low",
		resolutions: ["720p", "1080p"],
		maxReferenceImages: 10,
		minDurationSec: 3,
		maxDurationSec: 30,
		description: ANY_STYLE,
	},
	"Kling 4.5 Preview": {
		id: "klingai:kling-video@4.5-preview",
		cost: "high",
		speed: "low",
		resolutions: ["1080p"],
		maxReferenceImages: 0,
		minDurationSec: 3,
		maxDurationSec: 45,
		description:
			"Longest videos, from text or a start frame. Doesn't use character pictures, reference images or voices.",
	},
} as const;
