import type { CaptionStyle } from "./caption-style";
import { useProjectStoreHandle } from "../project/project-store-provider";
import { useVideoSetting } from "../project/use-video-setting";

/**
 * The project's caption style plus a patcher. Patches are written as a whole
 * style so the persisted value is always complete, never a partial left behind
 * by a deep merge. The patch lands on the style as it is when applied, so a
 * slow caller like a font upload never undoes edits made while it ran.
 */
export function useCaptionStyle(): [
	CaptionStyle,
	(patch: Partial<CaptionStyle>) => void,
] {
	const style = useVideoSetting("captionStyle");
	const store = useProjectStoreHandle();

	const setStyle = (patch: Partial<CaptionStyle>) => {
		const { videoSettings, updateVideoSettings } = store.getState();
		updateVideoSettings({
			captionStyle: { ...videoSettings.captionStyle, ...patch },
		});
	};

	return [style, setStyle];
}
