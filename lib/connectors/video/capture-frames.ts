import {
	ALL_FORMATS,
	CanvasSink,
	Input,
	UrlSource,
	type WrappedCanvas,
} from "mediabunny";
import zipObject from "lodash/zipObject";
import { memoAsync } from "@/lib/memo-async";
import { uploadFile } from "@/lib/upload/upload-file";
import { FRAMES, FRAME_KEYS, type FrameKey } from "./start-frame";

const JPEG_QUALITY = 0.92;

const PREVIEW_VIDEOS_KEPT = 40;

const POSTER_LONG_SIDE_PX = 720;

const POSTERS_KEPT = 200;

export type Frames = Record<FrameKey, Blob>;

const toJpeg = (canvas: HTMLCanvasElement): Promise<Blob> =>
	new Promise((resolve, reject) =>
		canvas.toBlob(
			(blob) =>
				blob ? resolve(blob) : reject(new Error("Could not encode the frame")),
			"image/jpeg",
			JPEG_QUALITY,
		),
	);

async function decodeFrames(
	videoUrl: string,
	endSec?: number,
): Promise<Frames> {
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
		const end = Math.min(mediaEnd, start + (endSec ?? Infinity));
		const frames: WrappedCanvas[] = [];
		for await (const frame of new CanvasSink(track).canvasesAtTimestamps(
			FRAME_KEYS.map((key) => start + (end - start) * FRAMES[key].at),
		)) {
			if (!frame) throw new Error("Could not decode the video's frames");
			frames.push(frame);
		}
		const jpegs = await Promise.all(
			frames.map(({ canvas }) => toJpeg(canvas as HTMLCanvasElement)),
		);
		return zipObject(FRAME_KEYS, jpegs) as Frames;
	} finally {
		input.dispose();
	}
}

/** Browser only. A hosted video never changes, so each cut of it is decoded once while it is among the latest. */
export const previewFrames = memoAsync(
	decodeFrames,
	(videoUrl: string, endSec?: number) => `${endSec ?? ""}@${videoUrl}`,
	{ max: PREVIEW_VIDEOS_KEPT },
);

/** Where a poster at `sec` into the media falls, kept on the track. */
export const posterTimestamp = (start: number, end: number, sec: number) =>
	Math.min(end, start + Math.max(0, sec));

async function decodePoster(videoUrl: string, sec: number): Promise<Blob> {
	const input = new Input({
		source: new UrlSource(videoUrl),
		formats: ALL_FORMATS,
	});
	try {
		const track = await input.getPrimaryVideoTrack();
		if (!track)
			throw new Error("The video has no picture to take a poster from");
		const [start, end] = await Promise.all([
			track.getFirstTimestamp(),
			track.computeDuration(),
		]);
		const scale = Math.min(
			1,
			POSTER_LONG_SIDE_PX / Math.max(track.displayWidth, track.displayHeight),
		);
		const frame = await new CanvasSink(track, {
			width: Math.round(track.displayWidth * scale),
		}).getCanvas(posterTimestamp(start, end, sec));
		if (!frame) throw new Error("Could not decode the video's poster frame");
		return await toJpeg(frame.canvas as HTMLCanvasElement);
	} finally {
		input.dispose();
	}
}

/** Browser only. A still of a hosted video at `sec`, small enough for a thumbnail, decoded once while it is among the latest. */
export const videoPoster = memoAsync(
	decodePoster,
	(videoUrl: string, sec: number) => `${sec}@${videoUrl}`,
	{ max: POSTERS_KEPT },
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
