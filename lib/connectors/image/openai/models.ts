import { IMAGE_FORMATS } from "../enums";

export const OPENAI_IMAGE_MODELS = {
	"GPT Image 2.6 Sunburst": {
		id: "gpt-image-2.6-sunburst",
		cost: "medium",
		speed: "low",
		resolutions: ["1152p", "1440p"],
		formats: IMAGE_FORMATS,
		description:
			"OpenAI's image model, best for detailed compositions and precise edits from reference images.",
	},
	"GPT Image 2.6 Flare": {
		id: "gpt-image-2.6-flare",
		cost: "medium",
		speed: "medium",
		resolutions: ["1152p", "1440p"],
		formats: IMAGE_FORMATS,
		description:
			"The faster GPT Image, for quick iterations on a composition or an edit.",
	},
} as const;
