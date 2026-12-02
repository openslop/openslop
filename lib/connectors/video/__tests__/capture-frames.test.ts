import { beforeEach, describe, expect, it, vi } from "vitest";

const media = vi.hoisted(() => ({
	track: null as {
		getFirstTimestamp: () => Promise<number>;
		computeDuration: () => Promise<number>;
		displayWidth: number;
		displayHeight: number;
	} | null,
	timestamps: [] as number[][],
	posters: [] as { timestamp: number; width?: number }[],
	missing: false,
	unencodable: false,
	dispose: vi.fn(),
	inputs: 0,
	uploads: 0,
}));

vi.mock("mediabunny", () => ({
	ALL_FORMATS: [],
	UrlSource: class {
		constructor(readonly url: string) {}
	},
	Input: class {
		constructor() {
			media.inputs++;
		}
		getPrimaryVideoTrack = () => Promise.resolve(media.track);
		dispose = media.dispose;
	},
	CanvasSink: class {
		constructor(
			_track: unknown,
			readonly options: { width?: number } = {},
		) {}
		async getCanvas(timestamp: number) {
			media.posters.push({ timestamp, width: this.options.width });
			return media.missing
				? null
				: {
						timestamp,
						canvas: {
							toBlob: (done: (blob: Blob | null) => void) =>
								done(new Blob([`poster@${timestamp}`], { type: "image/jpeg" })),
						},
					};
		}
		async *canvasesAtTimestamps(timestamps: number[]) {
			media.timestamps.push(timestamps);
			for (const timestamp of timestamps)
				yield media.missing
					? null
					: {
							timestamp,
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

const { previewFrames, captureFrames, videoPoster, posterTimestamp } =
	await import("../capture-frames");

beforeEach(() => {
	media.track = {
		getFirstTimestamp: () => Promise.resolve(0.5),
		computeDuration: () => Promise.resolve(8.5),
		displayWidth: 1080,
		displayHeight: 1920,
	};
	media.timestamps = [];
	media.posters = [];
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
			["https://img/frame@8.5"],
		);
		expect(media.timestamps).toEqual([[0.5, 4.5, 8.5]]);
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
		expect(await frames.last.text()).toBe("frame@8.5");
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
	it("takes its frames up to where it ends, decoding each cut once", async () => {
		await expect(
			captureFrames("https://vid/cut.mp4", ["first", "middle", "last"], 4),
		).resolves.toEqual([
			"https://img/frame@0.5",
			"https://img/frame@2.5",
			"https://img/frame@4.5",
		]);
		await previewFrames("https://vid/cut.mp4", 4);
		await previewFrames("https://vid/cut.mp4", 20);
		expect(media.timestamps).toEqual([
			[0.5, 2.5, 4.5],
			[0.5, 4.5, 8.5],
		]);
	});
});

describe("posterTimestamp", () => {
	it("counts from the track's first timestamp and stays on the track", () => {
		expect(posterTimestamp(0.5, 8.5, 0)).toBe(0.5);
		expect(posterTimestamp(0.5, 8.5, 3)).toBe(3.5);
		expect(posterTimestamp(0.5, 8.5, 20)).toBe(8.5);
		expect(posterTimestamp(0.5, 8.5, -1)).toBe(0.5);
	});
});

describe("videoPoster", () => {
	it("decodes one small still at the time asked for, once per time, and releases the file", async () => {
		const first = await videoPoster("https://vid/poster.mp4", 3);
		const again = await videoPoster("https://vid/poster.mp4", 3);
		expect(await first.text()).toBe("poster@3.5");
		expect(again).toBe(first);
		expect(media.posters).toEqual([{ timestamp: 3.5, width: 405 }]);
		expect(media.dispose).toHaveBeenCalledOnce();
	});

	it("decodes each trim of one file on its own", async () => {
		await videoPoster("https://vid/trims.mp4", 0);
		await videoPoster("https://vid/trims.mp4", 4);
		expect(media.posters.map(({ timestamp }) => timestamp)).toEqual([0.5, 4.5]);
	});

	it("keeps a video smaller than a thumbnail at its own size", async () => {
		media.track = {
			getFirstTimestamp: () => Promise.resolve(0),
			computeDuration: () => Promise.resolve(2),
			displayWidth: 320,
			displayHeight: 180,
		};
		await videoPoster("https://vid/small.mp4", 0);
		expect(media.posters).toEqual([{ timestamp: 0, width: 320 }]);
	});

	it("fails loudly for a file with no picture and tries again later", async () => {
		media.track = null;
		await expect(videoPoster("https://vid/none.mp4", 0)).rejects.toThrow(
			/no picture/,
		);
		media.missing = true;
		media.track = {
			getFirstTimestamp: () => Promise.resolve(0),
			computeDuration: () => Promise.resolve(2),
			displayWidth: 640,
			displayHeight: 360,
		};
		await expect(videoPoster("https://vid/none.mp4", 0)).rejects.toThrow(
			/Could not decode/,
		);
		media.missing = false;
		await expect(
			videoPoster("https://vid/none.mp4", 0),
		).resolves.toBeInstanceOf(Blob);
		expect(media.dispose).toHaveBeenCalledTimes(3);
	});
});
