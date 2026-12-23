import { CONTENT_TYPES } from "@/lib/canvas/types";
import type { ResolvedElement } from "../types";

export const resolvedElement = (
	overrides: Partial<ResolvedElement> & Pick<ResolvedElement, "id" | "type">,
): ResolvedElement => ({
	role: CONTENT_TYPES[overrides.type].role,
	layer: CONTENT_TYPES[overrides.type].layer,
	sceneId: "s1",
	sceneNumber: 1,
	prompt: "",
	url: `https://example.com/${overrides.id}`,
	trimDurationSec: 0,
	mediaDurationSec: 0,
	trimStartSec: 0,
	loops: 1,
	loop: false,
	volume: 10,
	motion: "none",
	...overrides,
});
