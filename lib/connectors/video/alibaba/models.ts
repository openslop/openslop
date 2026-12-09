const ANY_STYLE =
	"Works for live action and animation, with sound. Characters speak many languages.";

// Model ids as Alibaba Cloud Model Studio names them.
export const ALIBABA_VIDEO_MODELS = {
	"Wan 3.0": {
		id: "wan3.0-video",
		cost: "medium",
		speed: "low",
		resolutions: ["720p", "1080p"],
		maxDurationSec: 30,
		description: ANY_STYLE,
	},
	"Wan 3.0 Prime": {
		id: "wan3.0-video-prime",
		cost: "high",
		speed: "low",
		resolutions: ["720p", "1080p"],
		maxDurationSec: 30,
		description: `${ANY_STYLE} Runs ahead of Wan 3.0, and falls back to it at its price when Alibaba is busy.`,
	},
} as const;
