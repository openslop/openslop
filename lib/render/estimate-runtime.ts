import type { Descendant } from "slate";
import { isSpeech } from "@/lib/canvas/guards";
import { getContentElements, isScene } from "@/lib/canvas/scenes";
import { spokenWords } from "@/lib/canvas/spoken-words";
import { CONTENT_TYPES, type ContentElement } from "@/lib/canvas/types";
import type { AssetResult } from "@/lib/connectors/types";
import type { Version } from "@/lib/generation/element-generation";
import { getDuration } from "../canvas/element-playback";
import { estimateSpeechSec } from "../project/video-length";
import type { VideoSettings } from "../project/video-settings";
import { resolveElements } from "./resolve";
import { buildRenderLayout } from "./scene-builder";

const scriptedLengthSec = (element: ContentElement): number => {
	if (isSpeech(element)) return estimateSpeechSec(spokenWords(element));
	if (CONTENT_TYPES[element.type].outputKind === "video")
		return getDuration(element);
	return 0;
};

// Without a URL, resolveElements would drop an element or hold a placeholder for it.
const STAND_IN_URL = "estimate";

const scriptedResult = (element: ContentElement): AssetResult => ({
	durationSec: scriptedLengthSec(element),
	imageUrl: STAND_IN_URL,
	audioUrl: STAND_IN_URL,
	videoUrl: STAND_IN_URL,
});

/** The runtime after Generate All: pinned media keeps its own length, everything else runs the length the script sets. */
export const estimateRuntime = (
	descendants: Descendant[],
	settings: VideoSettings,
	getVersion: (id: string) => Version | null,
): number => {
	const scenes = descendants.filter(isScene);
	const results = new Map(
		getContentElements(descendants).map((element) => {
			const version = getVersion(element.id);
			return [
				element.id,
				version?.pinned ? version.result : scriptedResult(element),
			];
		}),
	);
	const resolved = resolveElements(scenes, (id) => results.get(id) ?? null);
	return buildRenderLayout(resolved, settings).totalDurationSec;
};
