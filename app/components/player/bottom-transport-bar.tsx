"use client";

import { memo } from "react";
import { ChevronsLeft, ChevronsRight, Pause, Play } from "@/components/ui/icon";
import { TooltipIconButton } from "@/components/ui/icon-button";
import { findAdjacentSegmentStart } from "@/lib/render/scene-segments";
import { BottomViewToggle } from "./bottom-view-toggle";
import { usePlayerControl } from "./player-control-context";
import { usePlayerPlacement } from "./player-placement-context";
import { useLayout } from "./render-layout-context";
import { usePlaybackBlocker } from "./use-playback-blocker";
import { usePlayerPlaying } from "./use-player-state";
import { useReadPlayhead } from "./use-playhead";
import { SegmentedSeekBar } from "./segmented-seek-bar";
import { TimelineZoomControl } from "./timeline/timeline-zoom-control";
import {
	FullscreenButton,
	ScenePill,
	TimeDisplay,
	VolumeControl,
} from "./player-controls";

const NOTHING_TO_PLAY = "Nothing to play yet";

function BottomTransportBarComponent() {
	const { player, jumpTo } = usePlayerControl();
	const { showPlayer } = usePlayerPlacement();
	const { layout, segments } = useLayout();
	const playbackBlocker = usePlaybackBlocker();
	const playing = usePlayerPlaying();
	const readPlayhead = useReadPlayhead();

	const canSeek = segments.length > 0;
	const blocker = canSeek ? playbackBlocker : NOTHING_TO_PLAY;
	const playLabel = playing ? "Pause" : "Play";

	const seekToAdjacentScene = (direction: -1 | 1) => {
		const target = findAdjacentSegmentStart(
			segments,
			readPlayhead(),
			layout.fps,
			direction,
		);
		if (target !== undefined) jumpTo(target);
	};

	return (
		<div className="@container relative z-20 flex w-full shrink-0 flex-col gap-1.5 px-4 py-2 text-body text-foreground">
			<SegmentedSeekBar />
			<div className="scrollbar-overlay flex min-w-0 items-center gap-2 overflow-x-auto @max-xl:mask-r-from-85%">
				<div className="flex flex-1 items-center gap-2">
					{canSeek && (
						<>
							<TimeDisplay />
							<div className="hidden @lg:contents">
								<ScenePill />
							</div>
						</>
					)}
				</div>

				<div className="flex items-center gap-1">
					<TooltipIconButton
						label={canSeek ? "Previous scene" : NOTHING_TO_PLAY}
						ariaLabel="Previous scene"
						unavailable={!canSeek}
						onClick={() => seekToAdjacentScene(-1)}
					>
						<ChevronsLeft />
					</TooltipIconButton>
					<TooltipIconButton
						label={blocker ?? playLabel}
						ariaLabel={playLabel}
						unavailable={blocker !== null}
						onClick={() => {
							showPlayer();
							player?.toggle();
						}}
					>
						{playing ? <Pause /> : <Play />}
					</TooltipIconButton>
					<TooltipIconButton
						label={canSeek ? "Next scene" : NOTHING_TO_PLAY}
						ariaLabel="Next scene"
						unavailable={!canSeek}
						onClick={() => seekToAdjacentScene(1)}
					>
						<ChevronsRight />
					</TooltipIconButton>
				</div>

				<div className="flex flex-1 items-center justify-end gap-1.5">
					<TimelineZoomControl />
					<VolumeControl />
					<FullscreenButton />
					<BottomViewToggle />
				</div>
			</div>
		</div>
	);
}

export const BottomTransportBar = memo(BottomTransportBarComponent);
