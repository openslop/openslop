import { beforeEach, describe, expect, it, vi } from "vitest";

const media = vi.hoisted(() => ({
	track: null as {
		getFirstTimestamp: () => Promise<number>;
		computeDuration: () => Promise<number>;
	} | null,
	timestamps: [] as number[][],
	missing: false,
	unencodable: false,
	dispose: vi.fn(),
	inputs: 0,
	uploads: 0,
}));

vi.mock("mediabunny", () => ({
	ALL_FORMATS: [],
	UrlSource: class {},
	Input: class {
		constructor() {
			media.inputs++;
		}
		getPrimaryVideoTrack = () => Promise.resolve(media.track);
		dispose = media.dispose;
	},
	CanvasSink: class {
		async *canvasesAtTimestamps(timestamps: number[]) {
			media.timestamps.push(timestamps);
			for (const timestamp of timestamps)
				yield media.missing
					? null
					: {
							canvas: {
								toBlob: (done: (blob: Blob | null) => void) =>
									done(
										media.unencodable
											? null
											: new Blob([`frame@${timestamp}`], {
													type: "image/jpeg",
												}),
									),
							},
						};
		}
	},
}));

vi.mock("@/lib/upload/upload-file", () => ({
	uploadFile: async (_kind: string, file: File) => {
		media.uploads++;
		return `https://img/${await file.text()}`;
	},
}));

const { previewFrames, captureFrames, lastFrameSec } =
	await import("../capture-frames");

const START_SEC = 0.5;
const END = START_SEC + lastFrameSec(8);
const CUT_AT_4 = START_SEC + lastFrameSec(4);

beforeEach(() => {
	media.track = {
		getFirstTimestamp: () => Promise.resolve(START_SEC),
		computeDuration: () => Promise.resolve(8.5),
	};
	media.timestamps = [];
	media.missing = false;
	media.unencodable = false;
	media.inputs = 0;
	media.uploads = 0;
});

describe("captureFrames", () => {
	it("decodes the beginning, middle and end once, uploads the frames asked for in that order, and releases the file", async () => {
		await expect(
			captureFrames("https://vid/a.mp4", ["middle", "first"]),
		).resolves.toEqual(["https://img/frame@4.5", "https://img/frame@0.5"]);
		await expect(captureFrames("https://vid/a.mp4", ["last"])).resolves.toEqual(
			[`https://img/frame@${END}`],
		);
		expect(media.timestamps).toEqual([[0.5, 4.5, END]]);
		expect(media.dispose).toHaveBeenCalledOnce();
	});

	it("fails loudly for a file with no picture, still releasing it", async () => {
		media.track = null;
		await expect(
			captureFrames("https://vid/audio-only.mp4", ["last"]),
		).rejects.toThrow(/no picture/);
		expect(media.dispose).toHaveBeenCalledOnce();
	});

	it("tries again after a failed decode", async () => {
		media.missing = true;
		await expect(
			captureFrames("https://vid/retry.mp4", ["last"]),
		).rejects.toThrow(/Could not decode/);
		media.missing = false;
		await expect(
			captureFrames("https://vid/retry.mp4", ["last"]),
		).resolves.toHaveLength(1);
	});

	it("fails loudly for a frame that will not encode", async () => {
		media.unencodable = true;
		await expect(
			captureFrames("https://vid/unencodable.mp4", ["last"]),
		).rejects.toThrow(/Could not encode/);
		expect(media.dispose).toHaveBeenCalledOnce();
	});
});

describe("previewFrames", () => {
	it("gives every frame by key from the same decode as the capture", async () => {
		const frames = await previewFrames("https://vid/shared.mp4");
		await captureFrames("https://vid/shared.mp4", ["first"]);
		expect(await frames.first.text()).toBe("frame@0.5");
		expect(await frames.middle.text()).toBe("frame@4.5");
		expect(await frames.last.text()).toBe(`frame@${END}`);
		expect(media.inputs).toBe(1);
	});

	it("drops the frames of old videos without ever uploading a frame twice", async () => {
		await captureFrames("https://vid/old.mp4", ["last"]);
		for (let n = 0; n < 60; n++)
			await previewFrames(`https://vid/newer-${n}.mp4`);
		expect(media.inputs).toBe(61);
		expect(media.uploads).toBe(1);

		await captureFrames("https://vid/old.mp4", ["last"]);
		expect(media.inputs).toBe(61);
		expect(media.uploads).toBe(1);

		await captureFrames("https://vid/old.mp4", ["first"]);
		expect(media.inputs).toBe(62);
		expect(media.uploads).toBe(2);

		await previewFrames("https://vid/newer-59.mp4");
		expect(media.inputs).toBe(62);
	});
});

describe("a video cut short", () => {
	it("takes its frames up to just before its cut, where the next shot starts, decoding each cut once", async () => {
		await expect(
			captureFrames("https://vid/cut.mp4", ["first", "middle", "last"], 4),
		).resolves.toEqual([
			"https://img/frame@0.5",
			"https://img/frame@2.5",
			`https://img/frame@${CUT_AT_4}`,
		]);
		await previewFrames("https://vid/cut.mp4", 4);
		await previewFrames("https://vid/cut.mp4", 20);
		expect(media.timestamps).toEqual([
			[0.5, 2.5, CUT_AT_4],
			[0.5, 4.5, END],
		]);
	});

	it("gives the last frame of the new cut after a trim, not the one uploaded before it", async () => {
		await expect(
			captureFrames("https://vid/trimmed.mp4", ["last"]),
		).resolves.toEqual([`https://img/frame@${END}`]);
		await expect(
			captureFrames("https://vid/trimmed.mp4", ["last"], 4),
		).resolves.toEqual([`https://img/frame@${CUT_AT_4}`]);
	});
});
