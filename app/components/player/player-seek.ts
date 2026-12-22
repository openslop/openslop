import type { PlayerRef } from "@remotion/player";

export type SeekablePlayer = Pick<
	PlayerRef,
	"pause" | "seekTo" | "play" | "getContainerNode"
>;

/** The composition's shared audio tags run on their own clock, so a seek must pause them or audio leaks from the old position. */
export function silenceMedia(player: SeekablePlayer) {
	const media = player.getContainerNode()?.querySelectorAll("audio, video");
	for (const tag of media ?? []) {
		if (tag instanceof HTMLMediaElement && !tag.paused) tag.pause();
	}
}

/** Played in the seek's own tick, the Player's frame driver stalls on the seek while its audio tags run on. */
export function resumeAfterSeek(player: SeekablePlayer) {
	requestAnimationFrame(() => player.play());
}

/** `pause()` keeps `seekTo` off its own pause-and-resume path, which also stalls. */
export function seekAndPlay(player: SeekablePlayer, frame: number) {
	player.pause();
	player.seekTo(frame);
	silenceMedia(player);
	resumeAfterSeek(player);
}
