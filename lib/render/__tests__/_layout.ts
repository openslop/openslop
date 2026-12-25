import {
	VideoSettingsSchema,
	type VideoSettings,
} from "@/lib/project/video-settings";
import { buildRenderLayout } from "../scene-builder";
import type { RenderLayout, ResolvedElement } from "../types";

export const layoutOf = (
	elements: ResolvedElement[],
	options?: Partial<VideoSettings>,
): RenderLayout =>
	buildRenderLayout(elements, { ...VideoSettingsSchema.parse({}), ...options });
