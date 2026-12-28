import chunk from "lodash/chunk";
import range from "lodash/range";
import {
	decodeFrames,
	toJpeg,
	type DecodedFrame,
} from "@/lib/connectors/video/capture-frames";
import { memoAsync } from "@/lib/memo-async";
import type { Trim } from "@/lib/render/types";
import { uploadFile } from "@/lib/upload/upload-file";
import { clamp } from "@/lib/utils";
import { seconds } from "./tools/define-tool";

/** Large enough to read a face or a caption on. */
const TILE_EDGE_PX = 512;
/** Most current vision models take this in without shrinking it. */
const SHEET_EDGE_PX = 2048;
/** Keeps an uploaded video of many minutes to a few sheets. */
const MAX_GAPS = 60;
const LABEL_PX = 28;

/** The first frame to the last, at most a second apart until `MAX_GAPS` spreads them wider. */
function sampleTimes({ trimStartSec, trimDurationSec }: Trim): number[] {
	const gaps = clamp(Math.ceil(trimDurationSec), 1, MAX_GAPS);
	return range(gaps + 1).map(
		(index) => trimStartSec + (trimDurationSec * index) / gaps,
	);
}

function drawLabel(
	context: CanvasRenderingContext2D,
	text: string,
	x: number,
	y: number,
) {
	context.font = `${LABEL_PX}px sans-serif`;
	context.textBaseline = "top";
	context.fillStyle = "black";
	context.fillRect(x, y, context.measureText(text).width + 12, LABEL_PX + 8);
	context.fillStyle = "white";
	context.fillText(text, x + 6, y + 6);
}

function drawSheet(frames: DecodedFrame[], columns: number): HTMLCanvasElement {
	const { width, height } = frames[0].canvas;
	const sheet = document.createElement("canvas");
	sheet.width = Math.min(columns, frames.length) * width;
	sheet.height = Math.ceil(frames.length / columns) * height;
	const context = sheet.getContext("2d");
	if (!context) throw new Error("Could not draw the video's frames");
	frames.forEach(({ at, canvas }, index) => {
		const x = (index % columns) * width;
		const y = Math.floor(index / columns) * height;
		context.drawImage(canvas, x, y);
		drawLabel(context, seconds(at), x, y);
	});
	return sheet;
}

/** Browser only. The trimmed video a frame a second, tiled in reading order with each frame's time in the whole video. */
export const contactSheets = memoAsync(
	async (videoUrl: string, trim: Trim) => {
		const frames = await decodeFrames(
			videoUrl,
			() => sampleTimes(trim),
			TILE_EDGE_PX,
		);
		const { width, height } = frames[0].canvas;
		const columns = Math.floor(SHEET_EDGE_PX / width);
		const rows = Math.floor(SHEET_EDGE_PX / height);
		return Promise.all(
			chunk(frames, columns * rows).map(async (tiles) => {
				const jpeg = await toJpeg(drawSheet(tiles, columns));
				const file = new File([jpeg], "contact-sheet.jpg", { type: jpeg.type });
				return {
					url: await uploadFile("image", file),
					times: tiles.map(({ at }) => at),
				};
			}),
		);
	},
	(videoUrl: string, { trimStartSec, trimDurationSec }: Trim) =>
		`${trimStartSec}+${trimDurationSec}@${videoUrl}`,
);
