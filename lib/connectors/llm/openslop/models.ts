import pick from "lodash/pick";
import { ANTHROPIC_TEXT_MODELS } from "../anthropic/models";
import { thinkingVariants } from "../reasoning";

export const OPENSLOP_LLM_MODELS = thinkingVariants(
	pick(ANTHROPIC_TEXT_MODELS, ["Claude Opus 5.5", "Claude Opus 5"]),
);
