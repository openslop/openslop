import {
	ALL_FORMATS,
	CanvasSink,
	Input,
	UrlSource,
	type InputVideoTrack,
} from "mediabunny";
import zipObject from "lodash/zipObject";
import { memoAsync } from "@/lib/memo-async";
import { FPS } from "@/lib/render/types";
import { uploadFile } from "@/lib/upload/upload-file";
import { FRAMES, FRAME_KEYS, type FrameKey } from "./start-frame";

const JPEG_QUALITY = 0.92;

const PREVIEW_VIDEOS_KEPT = 40;

export type Frames = Record<FrameKey, Blob>;

/** `at` is seconds into the video. */
export type DecodedFrame = { at: number; canvas: HTMLCanvasElement };

export const toJpeg = (canvas: HTMLCanvasElement): Promise<Blob> =>
	new Promise((resolve, reject) =>
		canvas.toBlob(
			(blob) =>
				blob ? resolve(blob) : reject(new Error("Could not encode the frame")),
			"image/jpeg",
			JPEG_QUALITY,
		),
	);

async function longEdge(track: InputVideoTrack, px: number) {
	const [width, height] = await Promise.all([
		track.getDisplayWidth(),
		track.getDisplayHeight(),
	]);
	return width > height ? { width: px } : { height: px };
}

/** The middle of the last frame played: the frame at the end itself is already the next shot. */
export const lastFrameSec = (endSec: number) => endSec - 0.5 / FPS;

/** Browser only. The frames at the seconds `timesIn` picks from the video's length. */
export async function decodeFrames(
	videoUrl: string,
	timesIn: (lengthSec: number) => number[],
	edgePx?: number,
): Promise<DecodedFrame[]> {
	const input = new Input({
		source: new UrlSource(videoUrl),
		formats: ALL_FORMATS,
	});
	try {
		const track = await input.getPrimaryVideoTrack();
		if (!track) throw new Error("The video has no picture to take frames from");
		const [start, mediaEnd] = await Promise.all([
			track.getFirstTimestamp(),
			track.computeDuration(),
		]);
		const times = timesIn(mediaEnd - start);
		const sink = new CanvasSink(
			track,
			edgePx ? await longEdge(track, edgePx) : undefined,
		);
		const canvases: HTMLCanvasElement[] = [];
		for await (const frame of sink.canvasesAtTimestamps(
			times.map((at) => start + at),
		)) {
			if (!frame) throw new Error("Could not decode the video's frames");
			canvases.push(frame.canvas as HTMLCanvasElement);
		}
		return canvases.map((canvas, index) => ({ at: times[index], canvas }));
	} finally {
		input.dispose();
	}
}

async function decodeNamedFrames(
	videoUrl: string,
	endSec = Infinity,
): Promise<Frames> {
	const frames = await decodeFrames(videoUrl, (lengthSec) => {
		const end = Math.min(lengthSec, endSec);
		return FRAME_KEYS.map((key) =>
			Math.min(end * FRAMES[key].at, lastFrameSec(end)),
		);
	});
	const jpegs = await Promise.all(frames.map(({ canvas }) => toJpeg(canvas)));
	return zipObject(FRAME_KEYS, jpegs) as Frames;
}

/** Browser only. A hosted video never changes, so each cut of it is decoded once while it is among the latest. */
export const previewFrames = memoAsync(
	decodeNamedFrames,
	(videoUrl: string, endSec?: number) => `${endSec ?? ""}@${videoUrl}`,
	{ max: PREVIEW_VIDEOS_KEPT },
);

const uploadFrame = memoAsync(
	async (videoUrl: string, key: FrameKey, endSec?: number): Promise<string> => {
		const jpeg = (await previewFrames(videoUrl, endSec))[key];
		return uploadFile(
			"image",
			new File([jpeg], `frame-${key}.jpg`, { type: jpeg.type }),
		);
	},
	(videoUrl, key, endSec) => `${key}:${endSec ?? ""}@${videoUrl}`,
);

/** Browser only. */
export const captureFrames = (
	videoUrl: string,
	keys: readonly FrameKey[],
	endSec?: number,
): Promise<string[]> =>
	Promise.all(keys.map((key) => uploadFrame(videoUrl, key, endSec)));
