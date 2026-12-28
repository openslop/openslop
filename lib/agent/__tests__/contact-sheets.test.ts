import { beforeEach, describe, expect, it, vi } from "vitest";
import { lastFrameSec } from "@/lib/connectors/video/capture-frames";
import { contactSheets } from "../contact-sheets";

type Drawn = { width: number; height: number; labels: string[] };

const frame = vi.hoisted(() => ({ width: 280, height: 158 }));
const sheets: Drawn[] = [];

vi.mock("@/lib/connectors/video/capture-frames", async (importActual) => ({
	...(await importActual<object>()),
	decodeFrames: async (_url: string, timesIn: () => number[]) =>
		timesIn().map((at) => ({ at, canvas: { ...frame } })),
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

const whole = (trimDurationSec: number) => ({
	trimStartSec: 0,
	trimDurationSec,
});

describe("contactSheets", () => {
	it("tiles a short video onto one sheet, first frame to last, each with its time", async () => {
		await expect(
			contactSheets("https://vid/short.mp4", whole(3)),
		).resolves.toEqual([
			{ url: "starts at 0.00s", times: [0, 1, 2, lastFrameSec(3)] },
		]);
		expect(sheets.map(({ labels }) => labels)).toEqual([
			["0.00s", "1.00s", "2.00s", "2.98s"],
		]);
	});

	it("times a clip's frames in the whole video, stopping short of the shot after its cut", async () => {
		const [{ times }] = await contactSheets("https://vid/long.mp4", {
			trimStartSec: 600,
			trimDurationSec: 3,
		});

		expect(times).toEqual([600, 601, 602, lastFrameSec(603)]);
		expect(times.at(-1)).toBeLessThan(603);
	});

	it.each([
		["landscape", { width: 280, height: 158 }],
		["portrait", { width: 158, height: 280 }],
	])("fits half a minute of %s video on one sheet", async (shape, size) => {
		Object.assign(frame, size);

		const [first, ...rest] = await contactSheets(
			`https://vid/${shape}.mp4`,
			whole(30),
		);

		expect(rest).toEqual([]);
		expect(first.times).toEqual([
			...Array.from({ length: 30 }, (_, sec) => sec),
			lastFrameSec(30),
		]);
		for (const { width, height } of sheets)
			expect(Math.max(width, height)).toBeLessThanOrEqual(1932);
	});

	it("keeps whole seconds for a length that isn't whole, then its last frame", async () => {
		const [{ times }] = await contactSheets(
			"https://vid/fraction.mp4",
			whole(5.04),
		);

		expect(times).toEqual([0, 1, 2, 3, 4, 5, lastFrameSec(5.04)]);
	});

	it("keeps a frame a second however long the video is", async () => {
		const long = await contactSheets("https://vid/long.mp4", whole(600));
		const times = long.flatMap((sheet) => sheet.times);

		expect(times).toEqual([
			...Array.from({ length: 600 }, (_, sec) => sec),
			lastFrameSec(600),
		]);
	});
});
