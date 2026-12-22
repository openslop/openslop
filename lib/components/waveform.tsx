"use client";

import {
	type KeyboardEvent,
	type MouseEvent,
	type Ref,
	useCallback,
	useEffect,
	useEffectEvent,
	useImperativeHandle,
	useMemo,
	useRef,
	useState,
} from "react";
import dynamic from "next/dynamic";
import { catchError } from "next/error";
import { Skeleton } from "@/components/ui/skeleton";
import { clamp, cn } from "@/lib/utils";
import { seekKeyStep, sliderKeyTarget } from "./slider-keys";
import { startPlayback, stopFailedPlayback } from "./start-playback";
import { useMediaSettled } from "./use-media-settled";

export interface WaveformProps {
	src: string;
	/** Playback gain, 0 to 1. */
	volume?: number;
	className?: string;
	onPlay?: () => void;
	onPause?: () => void;
	onTimeUpdate?: (time: number, duration: number) => void;
	onFinish?: () => void;
}

// Audio decodes in the browser only.
const WaveformBars = dynamic(
	() => import("./waveform-bars").then((module) => module.WaveformBars),
	{ ssr: false, loading: () => <Skeleton className="absolute inset-0" /> },
);

const NoBarsOnFailedDecode = catchError(() => null);

export interface WaveformHandle {
	play(): void;
	pause(): void;
	toggle(): void;
	seek(target: number): void;
}

export function Waveform({
	src,
	volume = 1,
	className,
	ref,
	onPlay,
	onPause,
	onTimeUpdate,
	onFinish,
}: WaveformProps & { ref?: Ref<WaveformHandle> }) {
	const audioRef = useRef<HTMLAudioElement>(null);
	const [audio, setAudio] = useState<HTMLAudioElement | null>(null);
	const [progress, setProgress] = useState(0);
	const audioSettled = useMediaSettled(audio);

	const handle = useMemo<WaveformHandle>(
		() => ({
			play() {
				const audio = audioRef.current;
				if (audio) startPlayback(audio);
			},
			pause() {
				audioRef.current?.pause();
			},
			toggle() {
				const audio = audioRef.current;
				if (!audio) return;
				if (audio.paused) startPlayback(audio);
				else audio.pause();
			},
			seek(target: number) {
				const audio = audioRef.current;
				if (!audio?.duration) return;
				const ratio = clamp(target, 0, 1);
				audio.currentTime = ratio * audio.duration;
				setProgress(ratio);
			},
		}),
		[],
	);
	useImperativeHandle(ref, () => handle, [handle]);

	const attachAudio = useCallback((element: HTMLAudioElement | null) => {
		audioRef.current = element;
		setAudio(element);
	}, []);

	// `volume` is a media property, not an HTML attribute, so React can't set
	// it. `audio` is a dependency so this also runs once the element attaches.
	useEffect(() => {
		if (audioRef.current) audioRef.current.volume = volume;
	}, [audio, volume]);

	const reportLoaded = useEffectEvent((duration: number) => {
		onTimeUpdate?.(0, duration);
	});
	useEffect(() => {
		if (audio && audioSettled) reportLoaded(audio.duration || 0);
	}, [audio, audioSettled]);

	const handleClick = (event: MouseEvent<HTMLDivElement>) => {
		const rect = event.currentTarget.getBoundingClientRect();
		handle.seek((event.clientX - rect.left) / rect.width);
	};

	const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
		const duration = audioRef.current?.duration;
		if (!duration) return;
		const target = sliderKeyTarget(event.key, progress, seekKeyStep(duration));
		if (target === null) return;
		event.preventDefault();
		handle.seek(target);
	};

	return (
		<>
			<div
				role="slider"
				tabIndex={audioSettled ? 0 : -1}
				aria-label="Seek"
				aria-valuemin={0}
				aria-valuemax={100}
				aria-valuenow={Math.round(progress * 100)}
				aria-disabled={!audioSettled || undefined}
				className={cn(
					"relative cursor-pointer rounded-md focus-ring",
					className,
				)}
				onClick={handleClick}
				onKeyDown={audioSettled ? handleKeyDown : undefined}
			>
				<NoBarsOnFailedDecode key={src}>
					<WaveformBars src={src} progress={progress} />
				</NoBarsOnFailedDecode>
			</div>
			<audio
				ref={attachAudio}
				src={src}
				crossOrigin="anonymous"
				preload="metadata"
				hidden
				onTimeUpdate={(event) => {
					const { currentTime, duration } = event.currentTarget;
					setProgress(duration ? currentTime / duration : 0);
					onTimeUpdate?.(currentTime, duration || 0);
				}}
				onPlay={onPlay}
				onPause={onPause}
				onEnded={(event) => {
					handle.seek(0);
					onTimeUpdate?.(0, event.currentTarget.duration || 0);
					onFinish?.();
				}}
				onError={(event) => stopFailedPlayback(event.currentTarget)}
			/>
		</>
	);
}
