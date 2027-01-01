export const BFL_IMAGE_MODELS = {
	"FLUX 3.1": {
		id: "flux-3.1-image",
		cost: "low",
		speed: "high",
		resolutions: ["720p", "1152p", "1440p"],
		formats: ["jpg", "png"],
		description:
			"Best for keeping characters consistent, with up to ten reference images.",
	},
	"FLUX 3": {
		id: "flux-3-image",
		cost: "medium",
		speed: "medium",
		resolutions: ["720p", "1152p", "1440p"],
		formats: ["png"],
		description: "Takes up to ten reference images and returns PNG.",
	},
	"FLUX.2 Pro": {
		id: "flux-2-pro",
		cost: "low",
		speed: "high",
		resolutions: ["720p", "1152p", "1440p"],
		description:
			"A quick, lower-cost FLUX that takes up to eight reference images.",
	},
	"FLUX.2 Max": {
		id: "flux-2-max",
		cost: "high",
		speed: "low",
		resolutions: ["720p", "1152p", "1440p"],
		description:
			"The most faithful FLUX.2 to prompts and up to eight reference images.",
	},
} as const;
