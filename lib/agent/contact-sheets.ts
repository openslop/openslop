import chunk from "lodash/chunk";
import range from "lodash/range";
import {
	decodeFrames,
	lastFrameSec,
	toJpeg,
	type DecodedFrame,
} from "@/lib/connectors/video/capture-frames";
import { seconds } from "@/lib/format";
import { memoAsync } from "@/lib/memo-async";
import { trimClip, trimPointSec } from "@/lib/render/clip-trim";
import { uploadFile } from "@/lib/upload/upload-file";

/** About 60 visual tokens a frame on Claude, with faces and captions still readable. */
const TILE_EDGE_PX = 280;
/** Claude 4.7 and later take up to 69 patches of 28 px a side without shrinking it. */
const SHEET_EDGE_PX = 1932;
const LABEL_PX = 20;
/** Tells frames with the same background apart. */
const GUTTER_PX = 8;

const tilesAcross = (tilePx: number) =>
	Math.floor(SHEET_EDGE_PX / (tilePx + GUTTER_PX));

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

function drawSheet(frames: DecodedFrame[], columns: number) {
	const tileWidth = frames[0].canvas.width + GUTTER_PX;
	const tileHeight = frames[0].canvas.height + GUTTER_PX;
	const sheet = document.createElement("canvas");
	sheet.width = Math.min(columns, frames.length) * tileWidth;
	sheet.height = Math.ceil(frames.length / columns) * tileHeight;
	const context = sheet.getContext("2d");
	if (!context) throw new Error("Could not draw the video's frames");
	context.fillStyle = "white";
	context.fillRect(0, 0, sheet.width, sheet.height);
	frames.forEach(({ at, canvas }, index) => {
		const x = (index % columns) * tileWidth;
		const y = Math.floor(index / columns) * tileHeight;
		context.drawImage(canvas, x, y);
		drawLabel(context, seconds(at), x, y);
	});
	return sheet;
}

async function uploadSheet(frames: DecodedFrame[], columns: number) {
	const jpeg = await toJpeg(drawSheet(frames, columns));
	const file = new File([jpeg], "contact-sheet.jpg", { type: jpeg.type });
	return {
		url: await uploadFile("image", file),
		times: frames.map(({ at }) => at),
	};
}

/** Browser only. The trimmed video a frame a second, tiled in reading order with each frame's time in the whole video. */
export const contactSheets = memoAsync(
	async (videoUrl: string, startSec: number, endSec?: number) => {
		const frames = await decodeFrames(
			videoUrl,
			(lengthSec) => {
				const trim = trimClip(lengthSec, startSec, endSec);
				return range(
					trim.trimStartSec,
					lastFrameSec(trimPointSec(trim, "end")),
				);
			},
			TILE_EDGE_PX,
		);
		const { width, height } = frames[0].canvas;
		const columns = tilesAcross(width);
		return Promise.all(
			chunk(frames, columns * tilesAcross(height)).map((sheet) =>
				uploadSheet(sheet, columns),
			),
		);
	},
	(videoUrl, startSec, endSec) => `${startSec}-${endSec ?? ""}@${videoUrl}`,
);
