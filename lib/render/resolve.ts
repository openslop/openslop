import { isForeground, isSpeech } from "@/lib/canvas/guards";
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
import { PLACEHOLDER_MEDIA } from "./placeholder";

/** What has a result, plus a placeholder for a visual still missing under generated speech. */
export function resolveElements(
	scenes: Scene[],
	getResult: (id: string) => AssetResult | null,
): ResolvedElement[] {
	const resolved: ResolvedElement[] = [];

	for (const [sceneIndex, scene] of scenes.entries()) {
		for (const [index, element] of scene.children.entries()) {
			const spec = CONTENT_TYPES[element.type];
			const identity = {
				id: element.id,
				type: element.type,
				role: spec.role,
				layer: spec.layer,
				sceneId: scene.id,
				sceneNumber: sceneIndex + 1,
				prompt: getPromptText(element),
			};
			const result = getResult(element.id);
			const url = getPrimaryUrl(result, spec.outputKind);
			if (!result || !url) {
				const generatedSpeechPlaysOver =
					isForeground(element) &&
					isSpeech(
						scene.children
							.slice(index + 1)
							.find((after) =>
								isSpeech(after)
									? getResult(after.id) !== null
									: isForeground(after),
							),
					);
				if (generatedSpeechPlaysOver)
					resolved.push({ ...identity, ...PLACEHOLDER_MEDIA });
				continue;
			}

			const { durationSec: mediaDurationSec, textTimestamps } = result;

			resolved.push({
				...identity,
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
