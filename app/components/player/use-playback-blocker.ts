import { useSloppy } from "../sloppy/sloppy-provider";
import { WAIT_FOR_SLOPPY } from "../sloppy/turn-display";
import { useLayout } from "./render-layout-context";

/** Why the preview has no player to play right now, or null. */
export function usePlaybackBlocker() {
	const { ready } = useLayout();
	const { writingScript } = useSloppy();
	if (writingScript) return WAIT_FOR_SLOPPY;
	if (!ready) return "Wait for the video to be ready";
	return null;
}
