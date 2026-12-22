import { CONTENT_TYPES, type Scene } from "@/lib/canvas/types";
import { getPromptText } from "@/lib/generation/inputs";
import { getPrimaryUrl } from "@/lib/connectors/asset-url";
import type { AssetResult } from "@/lib/connectors/types";
import type { ResolvedElement } from "./types";
import { getTrimEnd, getTrimStart } from "../canvas/element-attributes";
import {
	getLoop,
	getLoops,
	getMotion,
	getVolume,
} from "../canvas/element-playback";
import { trimClip } from "./clip-trim";

export function resolveElements(
	scenes: Scene[],
	getResult: (id: string) => AssetResult | null,
): ResolvedElement[] {
	const resolved: ResolvedElement[] = [];

	for (const [sceneIndex, scene] of scenes.entries()) {
		for (const element of scene.children) {
			const result = getResult(element.id);
			if (!result) continue;

			const spec = CONTENT_TYPES[element.type];
			const url = getPrimaryUrl(result, spec.outputKind);
			if (!url) continue;

			const { durationSec: mediaDurationSec, textTimestamps } = result;

			resolved.push({
				id: element.id,
				type: element.type,
				role: spec.role,
				layer: spec.layer,
				sceneId: scene.id,
				sceneNumber: sceneIndex + 1,
				prompt: getPromptText(element),
				url,
				...trimClip(
					mediaDurationSec,
					getTrimStart(element),
					getTrimEnd(element),
				),
				mediaDurationSec,
				loops: getLoops(element),
				loop: getLoop(element),
				volume: getVolume(element),
				motion: getMotion(element),
				captions: textTimestamps?.length ? textTimestamps : undefined,
			});
		}
	}

	return resolved;
}
