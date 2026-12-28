import React, { Fragment, useMemo } from "react";
import { Audio } from "@remotion/media";
import {
	AbsoluteFill,
	Freeze,
	Loop,
	OffthreadVideo,
	Sequence,
	useCurrentFrame,
	useVideoConfig,
} from "remotion";
import { linearTiming, TransitionSeries } from "@remotion/transitions";
import type { RenderLayout, ResolvedElement } from "@/lib/render/types";
import { layoutCaptions } from "@/lib/render/caption-sequences";
import { frameSpan, toFrames } from "@/lib/render/frames";
import { totalDuration } from "@/lib/render/sequences";
import { audioFadeSec } from "@/lib/render/audio-fade";
import { getPresentation } from "@/lib/render/transition-presentations";
import { audioVolume } from "@/lib/render/audio-volume";
import { volumeToGain } from "@/lib/canvas/element-attributes";
import { CONTENT_TYPES } from "@/lib/canvas/types";
import { Captions } from "../components/captions";
import { FilmGrain } from "../components/film-grain";
import { FrameImage } from "../components/frame-image";
import { MotionLayer } from "../components/motion-layer";
import { RgbSplit } from "../components/rgb-split";

// Premount early so a video decodes before it shows; a Player stall stutters audio.
const FOREGROUND_PREMOUNT_SEC = 2;
const LAYER_PREMOUNT_SEC = 1;

const coverStyle: React.CSSProperties = {
	width: "100%",
	height: "100%",
	objectFit: "cover",
};

const blackBg: React.CSSProperties = { backgroundColor: "black" };

const fallbackHtml5AudioProps = { crossOrigin: "anonymous" } as const;

function ElementAudio({ element }: { element: ResolvedElement }) {
	const { durationInFrames, fps } = useVideoConfig();
	const gain = volumeToGain(element.volume);
	const fadeFrames = toFrames(audioFadeSec(element), fps);
	const volume = useMemo(
		() => audioVolume(gain, durationInFrames, fadeFrames),
		[gain, durationInFrames, fadeFrames],
	);
	return (
		<Audio
			src={element.url}
			trimBefore={toFrames(element.trimStartSec, fps)}
			volume={volume}
			fallbackHtml5AudioProps={fallbackHtml5AudioProps}
		/>
	);
}

/** A looping video restarts at its out-point; a single pass freezes on its last frame, silent, for the rest of the scene. */
function ElementVideo({ element }: { element: ResolvedElement }) {
	const { fps } = useVideoConfig();
	const frame = useCurrentFrame();
	const playFrames = Math.max(1, toFrames(element.trimDurationSec, fps));
	const frozen = !element.loop && frame >= playFrames;
	const video = (
		<OffthreadVideo
			src={element.url}
			trimBefore={toFrames(element.trimStartSec, fps)}
			style={coverStyle}
			volume={volumeToGain(element.volume)}
			muted={frozen}
		/>
	);
	if (element.loop)
		return (
			<Loop durationInFrames={playFrames} layout="none">
				{video}
			</Loop>
		);
	return (
		<Freeze frame={playFrames - 1} active={frozen}>
			{video}
		</Freeze>
	);
}

function SequenceContent({ element }: { element: ResolvedElement }) {
	switch (element.layer) {
		case "visual":
			return (
				<MotionLayer effect={element.motion}>
					{CONTENT_TYPES[element.type].outputKind === "image" ? (
						<FrameImage src={element.url} style={coverStyle} />
					) : (
						<ElementVideo element={element} />
					)}
				</MotionLayer>
			);
		case "audio":
			return <ElementAudio element={element} />;
	}
}

/** Mounts only what is in range: Remotion re-renders every mounted sequence on each frame, even one showing nothing. */
function LayeredSequences({ sequences }: Pick<RenderLayout, "sequences">) {
	const frame = useCurrentFrame();
	const { fps } = useVideoConfig();
	const premountFor = toFrames(LAYER_PREMOUNT_SEC, fps);
	return Object.entries(sequences).flatMap(([type, sequencesOfType]) =>
		(sequencesOfType ?? []).map(({ element, start, ...slot }, index) => {
			const { from, durationInFrames } = frameSpan(
				start,
				totalDuration(slot),
				fps,
			);
			if (frame < from - premountFor || frame >= from + durationInFrames)
				return null;
			return (
				<Sequence
					key={`${type}-${element.id}-${index}`}
					from={from}
					durationInFrames={durationInFrames}
					premountFor={premountFor}
				>
					<SequenceContent element={element} />
				</Sequence>
			);
		}),
	);
}

export const VideoComposition: React.FC<RenderLayout> = ({
	series,
	sequences,
	fps,
	width,
	height,
	transitionType,
	transitionDurationSec,
	captions,
	captionStyle,
	filmGrain,
	rgbSplit,
}) => {
	const transitionFrames = toFrames(transitionDurationSec, fps);
	const transitionSeriesNodes = useMemo(() => {
		const timing = linearTiming({ durationInFrames: transitionFrames });
		const presentation = getPresentation(transitionType, { width, height });
		return series.map(({ element, ...slot }, index) => (
			<Fragment key={element.id}>
				{index > 0 && transitionFrames > 0 && (
					<TransitionSeries.Transition
						presentation={presentation}
						timing={timing}
					/>
				)}
				<TransitionSeries.Sequence
					durationInFrames={toFrames(totalDuration(slot), fps)}
					premountFor={toFrames(FOREGROUND_PREMOUNT_SEC, fps)}
				>
					<SequenceContent element={element} />
				</TransitionSeries.Sequence>
			</Fragment>
		));
	}, [fps, series, transitionFrames, transitionType, width, height]);
	const captionSequences = useMemo(
		() => layoutCaptions({ series, sequences, captions, captionStyle }),
		[series, sequences, captions, captionStyle],
	);

	return (
		<AbsoluteFill style={blackBg}>
			<RgbSplit enabled={rgbSplit}>
				<TransitionSeries>{transitionSeriesNodes}</TransitionSeries>
				<LayeredSequences sequences={sequences} />
				<Captions captions={captionSequences} style={captionStyle} />
			</RgbSplit>
			{filmGrain && <FilmGrain />}
		</AbsoluteFill>
	);
};
