import type { CaptionStyle } from "./caption-style";
import { useProjectStoreHandle } from "../project/project-store-provider";
import { useVideoSetting } from "../project/use-video-setting";

/** Patches land on the latest whole style, so a slow caller never undoes edits made meanwhile. */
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
