import { beforeEach, describe, expect, it, vi } from "vitest";
import { lastFrameSec } from "@/lib/connectors/video/capture-frames";
import { contactSheets } from "../contact-sheets";

type Drawn = { width: number; height: number; labels: string[] };

const frame = vi.hoisted(() => ({ width: 500, height: 281 }));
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
	Object.assign(frame, { width: 500, height: 281 });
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
		["landscape", { width: 500, height: 281 }],
		["portrait", { width: 281, height: 500 }],
	])("fits half a minute of %s video on two sheets", async (shape, size) => {
		Object.assign(frame, size);

		const [first, second, ...rest] = await contactSheets(
			`https://vid/${shape}.mp4`,
			whole(30),
		);

		expect(rest).toEqual([]);
		expect([...first.times, ...second.times]).toEqual([
			...Array.from({ length: 30 }, (_, sec) => sec),
			lastFrameSec(30),
		]);
		for (const { width, height } of sheets)
			expect(Math.max(width, height)).toBeLessThanOrEqual(2048);
	});

	it("never leaves over a second between frames of a length that isn't whole", async () => {
		const [{ times }] = await contactSheets(
			"https://vid/fraction.mp4",
			whole(5.04),
		);

		expect(times.at(-1)).toBe(lastFrameSec(5.04));
		times
			.slice(1)
			.forEach((at, index) => expect(at - times[index]).toBeLessThanOrEqual(1));
	});

	it("spreads the frames of a long video instead of adding sheets without end", async () => {
		const long = await contactSheets("https://vid/long.mp4", whole(1200));

		expect(long.length).toBeLessThanOrEqual(3);
		expect(long.at(-1)?.times.at(-1)).toBe(lastFrameSec(1200));
	});
});
