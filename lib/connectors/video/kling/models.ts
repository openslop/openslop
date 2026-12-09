const ANY_STYLE =
	"Works for live action and animation. Characters speak many languages.";

// Model ids as Kling's own API names them in each request's path.
export const KLING_VIDEO_MODELS = {
	"Kling 4.0": {
		id: "kling-4.0",
		cost: "high",
		speed: "low",
		resolutions: ["720p", "1080p"],
		maxDurationSec: 30,
		description: ANY_STYLE,
	},
	"Kling 4.0 Flash": {
		id: "kling-4.0-flash",
		cost: "medium",
		speed: "medium",
		resolutions: ["720p"],
		maxDurationSec: 20,
		description: `${ANY_STYLE} Faster and cheaper than Kling 4.0, at up to 720p.`,
	},
} as const;
