import { beforeEach, describe, expect, it, vi } from "vitest";
import { lastFrameSec } from "@/lib/connectors/video/capture-frames";
import { contactSheets } from "../contact-sheets";

type Drawn = { width: number; height: number; labels: string[] };

const frame = vi.hoisted(() => ({ width: 280, height: 158 }));
const video = vi.hoisted(() => ({ lengthSec: 0 }));
const sheets: Drawn[] = [];

vi.mock("@/lib/connectors/video/capture-frames", async (importActual) => ({
	...(await importActual<object>()),
	decodeFrames: async (_url: string, timesIn: (sec: number) => number[]) =>
		timesIn(video.lengthSec).map((at) => ({ at, canvas: { ...frame } })),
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

describe("contactSheets", () => {
	it("tiles a short video onto one sheet, first frame to last, each with its time", async () => {
		await expect(sheetsOf("short", 3)).resolves.toEqual([
			{ url: "starts at 0.00s", times: [0, 1, 2, lastFrameSec(3)] },
		]);
		expect(sheets.map(({ labels }) => labels)).toEqual([
			["0.00s", "1.00s", "2.00s", "2.98s"],
		]);
	});

	it("times a clip's frames in the whole video, stopping short of the shot after its cut", async () => {
		const [{ times }] = await sheetsOf("clip", 1200, 600, 603);

		expect(times).toEqual([600, 601, 602, lastFrameSec(603)]);
		expect(times.at(-1)).toBeLessThan(603);
	});

	it.each([
		["landscape", { width: 280, height: 158 }],
		["portrait", { width: 158, height: 280 }],
	])("fits half a minute of %s video on one sheet", async (shape, size) => {
		Object.assign(frame, size);

		const [first, ...rest] = await sheetsOf(shape, 30);

		expect(rest).toEqual([]);
		expect(first.times).toEqual([
			...Array.from({ length: 30 }, (_, sec) => sec),
			lastFrameSec(30),
		]);
		for (const { width, height } of sheets)
			expect(Math.max(width, height)).toBeLessThanOrEqual(1932);
	});

	it("keeps whole seconds for a length that isn't whole, then its last frame", async () => {
		const [{ times }] = await sheetsOf("fraction", 5.04);

		expect(times).toEqual([0, 1, 2, 3, 4, 5, lastFrameSec(5.04)]);
	});

	it("keeps a frame a second however long the video is", async () => {
		const long = await sheetsOf("long", 600);
		const times = long.flatMap((sheet) => sheet.times);

		expect(times).toEqual([
			...Array.from({ length: 600 }, (_, sec) => sec),
			lastFrameSec(600),
		]);
	});
});
