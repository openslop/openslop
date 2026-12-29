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

type Layout = { columns: number; rows: number; width: number; height: number };

/** Whole seconds from the trim's start, then its last played frame. */
function sampleTimes(
	lengthSec: number,
	startSec: number,
	endSec?: number,
): number[] {
	const trim = trimClip(lengthSec, startSec, endSec);
	const lastSec = lastFrameSec(trimPointSec(trim, "end"));
	return [...range(trim.trimStartSec, lastSec), lastSec];
}

const tilesAcross = (tilePx: number) =>
	Math.floor((SHEET_EDGE_PX + GUTTER_PX) / (tilePx + GUTTER_PX));

const edgeAcross = (tiles: number, tilePx: number) =>
	tiles * (tilePx + GUTTER_PX) - GUTTER_PX;

function layoutOf({ canvas: { width, height } }: DecodedFrame): Layout {
	return {
		columns: tilesAcross(width),
		rows: tilesAcross(height),
		width,
		height,
	};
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

function drawSheet(
	frames: DecodedFrame[],
	{ columns, width, height }: Layout,
): HTMLCanvasElement {
	const sheet = document.createElement("canvas");
	sheet.width = edgeAcross(Math.min(columns, frames.length), width);
	sheet.height = edgeAcross(Math.ceil(frames.length / columns), height);
	const context = sheet.getContext("2d");
	if (!context) throw new Error("Could not draw the video's frames");
	context.fillStyle = "white";
	context.fillRect(0, 0, sheet.width, sheet.height);
	frames.forEach(({ at, canvas }, index) => {
		const x = (index % columns) * (width + GUTTER_PX);
		const y = Math.floor(index / columns) * (height + GUTTER_PX);
		context.drawImage(canvas, x, y);
		drawLabel(context, seconds(at), x, y);
	});
	return sheet;
}

async function uploadSheet(frames: DecodedFrame[], layout: Layout) {
	const jpeg = await toJpeg(drawSheet(frames, layout));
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
			(lengthSec) => sampleTimes(lengthSec, startSec, endSec),
			TILE_EDGE_PX,
		);
		const layout = layoutOf(frames[0]);
		return Promise.all(
			chunk(frames, layout.columns * layout.rows).map((sheet) =>
				uploadSheet(sheet, layout),
			),
		);
	},
	(videoUrl, startSec, endSec) => `${startSec}-${endSec ?? ""}@${videoUrl}`,
);
