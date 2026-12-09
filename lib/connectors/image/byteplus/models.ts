// The model id as BytePlus ModelArk names it, matching ComfyUI's BytePlus nodes.
export const BYTEPLUS_IMAGE_MODELS = {
	"Seedream 5.5": {
		id: "seedream-5-5-261028",
		cost: "low",
		speed: "medium",
		resolutions: ["1080p", "1440p"],
		formats: ["png"],
		description:
			"ByteDance's newest image model, a step up from Seedream 5 Lite in detail and edits from reference images.",
	},
} as const;
