import pick from "lodash/pick";
import { RUNWARE_VIDEO_MODELS } from "../runware/models";

export const OPENSLOP_VIDEO_MODELS = pick(RUNWARE_VIDEO_MODELS, [
	"Seedance 2.6",
	"Seedance 2.6 Flash",
	"Kling 3 Omni",
	"Kling 4 Omni",
	"Kling 4.5 Preview",
]);
