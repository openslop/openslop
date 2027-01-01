import range from "lodash/range";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { seconds } from "@/lib/format";
import { contactSheets } from "../contact-sheets";

type Drawn = { width: number; height: number; labels: string[] };

const frame = vi.hoisted(() => ({ width: 280, height: 158 }));
const video = vi.hoisted(() => ({ lengthSec: 0 }));
const sheets: Drawn[] = [];

vi.mock("@/lib/connectors/video/capture-frames", async (importActual) => ({
	...(await importActual<object>()),
	decodeFrames: async (_url: string, timesIn: (sec: number) => number[]) =>
		timesIn(video.lengthSec).map((atSec) => ({ atSec, canvas: { ...frame } })),
}));
vi.mock("@/lib/upload/upload-file", () => ({
	uploadFile: (_kind: string, file: File) => file.text(),
}));

const blankSheet = () => {
	const labels: string[] = [];
	const sheet = {
		width: 0,
		height: 0,
		labels,
		getContext: () => ({
			drawImage: () => {},
			fillRect: () => {},
			measureText: () => ({ width: 0 }),
			fillText: (text: string) => labels.push(text),
		}),
		toBlob: (done: (blob: Blob) => void) =>
			done(new Blob([`starts at ${labels[0]}`])),
	};
	sheets.push(sheet);
	return sheet;
};

beforeEach(() => {
	sheets.length = 0;
	Object.assign(frame, { width: 280, height: 158 });
	vi.stubGlobal("document", { createElement: blankSheet });
});

const sheetsOf = (
	name: string,
	lengthSec: number,
	startSec = 0,
	endSec?: number,
) => {
	video.lengthSec = lengthSec;
	return contactSheets(`https://vid/${name}.mp4`, startSec, endSec);
};

const drawnTimes = () => sheets.flatMap(({ labels }) => labels);

describe("contactSheets", () => {
	it("tiles a short video onto one sheet, each frame with its time", async () => {
		await expect(sheetsOf("short", 3)).resolves.toEqual([
			{ url: "starts at 0.00s" },
		]);
		expect(drawnTimes()).toEqual([0, 1, 2].map(seconds));
	});

	it("times a clip's frames in the whole video, stopping short of the shot after its cut", async () => {
		await sheetsOf("clip", 1200, 1.3, 8.3);

		expect(drawnTimes()).toEqual(range(1.3, 8).map(seconds));
	});

	it("looks at each clip cut from one video on its own", async () => {
		await sheetsOf("cuts", 1200, 0, 2);
		await sheetsOf("cuts", 1200, 600, 602);

		expect(drawnTimes()).toEqual([0, 1, 600, 601].map(seconds));
	});

	it.each([
		["landscape", { width: 280, height: 158 }],
		["portrait", { width: 158, height: 280 }],
	])("fits half a minute of %s video on one sheet", async (shape, size) => {
		Object.assign(frame, size);

		await expect(sheetsOf(shape, 30)).resolves.toHaveLength(1);

		expect(drawnTimes()).toEqual(range(30).map(seconds));
		for (const { width, height } of sheets)
			expect(Math.max(width, height)).toBeLessThanOrEqual(1932);
	});

	it("keeps whole seconds for a length that isn't whole", async () => {
		await sheetsOf("fraction", 5.04);

		expect(drawnTimes()).toEqual(range(6).map(seconds));
	});

	it("keeps a frame a second however long the video is", async () => {
		await sheetsOf("long", 600);

		expect(drawnTimes()).toEqual(range(600).map(seconds));
	});
});
