/** The composition's shared audio tags run on their own clock, so a seek must pause them or audio leaks from the old position. */
export function silenceMediaIn(node: HTMLElement | null) {
	if (!node) return;
	for (const media of node.querySelectorAll("audio, video")) {
		if (media instanceof HTMLMediaElement && !media.paused) media.pause();
	}
}
