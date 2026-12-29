"use client";

import type { PlayerRef } from "@remotion/player";
import dynamic from "next/dynamic";
import { useState, type Ref } from "react";
import { Pause, Play } from "@/components/ui/icon";
import { CaptionLineContext } from "@/components/captions/caption-line";
import type { RenderLayout } from "@/lib/render/types";
import { ToastErrorBoundary } from "../toast-error-boundary";
import { ActiveSceneSync } from "./active-scene-sync";
import { EditableCaptionLine } from "./editable-caption-line";
import { usePlayerControl } from "./player-control-context";
import { PlayingElementsSync } from "./playing-elements-sync";
import { usePlayerFullscreen } from "./use-player-state";

const fullSizeStyle = { width: "100%", height: "100%" };

const passThroughStyle = {
	...fullSizeStyle,
	pointerEvents: "none",
} as const;

const RemotionPlayer = dynamic(
	async () => {
		const [{ Player }, { VideoComposition }] = await Promise.all([
			import("@remotion/player"),
			import("@/remotion/compositions/video-composition"),
		]);

		function RemotionPlayerInner({
			layout,
			playerRef,
			controls,
		}: {
			layout: RenderLayout;
			playerRef: Ref<PlayerRef>;
			controls: boolean;
		}) {
			return (
				<Player
					ref={playerRef}
					component={VideoComposition}
					inputProps={layout}
					durationInFrames={layout.totalFrames}
					fps={layout.fps}
					compositionWidth={layout.width}
					compositionHeight={layout.height}
					style={controls ? fullSizeStyle : passThroughStyle}
					clickToPlay={false}
					controls={controls}
					acknowledgeRemotionLicense
					numberOfSharedAudioTags={10}
				/>
			);
		}

		return { default: RemotionPlayerInner };
	},
	{ ssr: false },
);

type Flash = { key: number; playing: boolean };

function PlayPauseFlash({ flash }: { flash: Flash | null }) {
	if (!flash) return null;
	return (
		<div className="pointer-events-none absolute inset-0 grid place-items-center">
			<span
				key={flash.key}
				className="grid h-20 w-20 place-items-center rounded-full bg-on-media/55 text-on-media-foreground animate-[flashFade_500ms_ease-out_forwards]"
			>
				{flash.playing ? <Play size={28} /> : <Pause size={28} />}
			</span>
		</div>
	);
}

export function ProjectPreview({ layout }: { layout: RenderLayout }) {
	const { player, registerPlayer } = usePlayerControl();
	const isFullscreen = usePlayerFullscreen();
	const [flash, setFlash] = useState<Flash | null>(null);
	const toggleAndFlash = () => {
		if (!player) return;
		const willPlay = !player.isPlaying();
		player.toggle();
		setFlash((prev) => ({ key: (prev?.key ?? 0) + 1, playing: willPlay }));
	};
	// Clicks pass through the video to the play button, except on a caption line.
	return (
		<div className="relative h-full w-full overflow-hidden">
			<button
				type="button"
				aria-label="Play or pause"
				className="absolute inset-0 cursor-pointer focus-ring focus-visible:ring-inset"
				onClick={toggleAndFlash}
			/>
			<ToastErrorBoundary label="Player">
				<CaptionLineContext value={EditableCaptionLine}>
					<RemotionPlayer
						layout={layout}
						playerRef={registerPlayer}
						controls={isFullscreen}
					/>
				</CaptionLineContext>
			</ToastErrorBoundary>
			<PlayPauseFlash flash={flash} />
			<ActiveSceneSync />
			<PlayingElementsSync />
		</div>
	);
}
