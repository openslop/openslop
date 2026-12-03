import { describe, expect, it } from "vitest";
import {
	UploadKindSchema,
	acceptedTypes,
	partitionFiles,
	UPLOAD_KINDS,
	UPLOAD_PATHNAME,
	uploadPathname,
} from "../upload-files";

const MAX_IMAGE_UPLOAD_BYTES = UPLOAD_KINDS.image.maxBytes;

const makeFile = (name: string, type: string, size = 1) =>
	new File([new Uint8Array(size)], name, { type });

describe("partitionFiles", () => {
	it("accepts image files under the size cap", async () => {
		const png = makeFile("a.png", "image/png");
		const webp = makeFile("b.webp", "image/webp");

		expect(await partitionFiles([png, webp], ["image"])).toEqual({
			accepted: [
				{ file: png, kind: "image" },
				{ file: webp, kind: "image" },
			],
			rejected: [],
		});
	});

	it("rejects non-image files", async () => {
		const pdf = makeFile("script.pdf", "application/pdf");

		expect(await partitionFiles([pdf], ["image"])).toEqual({
			accepted: [],
			rejected: [{ name: "script.pdf", reason: "is not an image" }],
		});
	});

	it("rejects image formats the export cannot decode", async () => {
		const svg = makeFile("logo.svg", "image/svg+xml");

		expect(await partitionFiles([svg], ["image"])).toEqual({
			accepted: [],
			rejected: [{ name: "logo.svg", reason: "is not an image" }],
		});
	});

	it("rejects images over the size cap", async () => {
		const huge = makeFile("huge.png", "image/png", MAX_IMAGE_UPLOAD_BYTES + 1);

		expect(await partitionFiles([huge], ["image"])).toEqual({
			accepted: [],
			rejected: [{ name: "huge.png", reason: "is over 10 MB" }],
		});
	});

	it("keeps the accepted files when only some are rejected", async () => {
		const ok = makeFile("ok.png", "image/png");
		const bad = makeFile("bad.txt", "text/plain");

		const { accepted, rejected } = await partitionFiles(
			[ok, bad, ok],
			["image"],
		);

		expect(accepted.map(({ file }) => file)).toEqual([ok, ok]);
		expect(rejected).toHaveLength(1);
	});

	it("treats a file exactly at the cap as acceptable", async () => {
		const exact = makeFile("exact.png", "image/png", MAX_IMAGE_UPLOAD_BYTES);

		expect((await partitionFiles([exact], ["image"])).accepted).toEqual([
			{ file: exact, kind: "image" },
		]);
	});

	it("takes videos only as videos", async () => {
		const clip = makeFile("clip.mp4", "video/mp4");
		const still = makeFile("still.png", "image/png");

		expect(await partitionFiles([clip, still], ["video"])).toEqual({
			accepted: [{ file: clip, kind: "video" }],
			rejected: [{ name: "still.png", reason: "is not a video" }],
		});
	});

	it("holds videos to their own size cap", async () => {
		const big = makeFile("big.mp4", "video/mp4", MAX_IMAGE_UPLOAD_BYTES + 1);
		const huge = makeFile(
			"huge.mp4",
			"video/mp4",
			UPLOAD_KINDS.video.maxBytes + 1,
		);

		expect(await partitionFiles([big, huge], ["video"])).toEqual({
			accepted: [{ file: big, kind: "video" }],
			rejected: [{ name: "huge.mp4", reason: "is over 500 MB" }],
		});
	});

	it("takes audio only as audio", async () => {
		const song = makeFile("song.mp3", "audio/mpeg");
		const clip = makeFile("clip.mp4", "video/mp4");

		expect(await partitionFiles([song, clip], ["audio"])).toEqual({
			accepted: [{ file: song, kind: "audio" }],
			rejected: [{ name: "clip.mp4", reason: "is not audio" }],
		});
	});

	it("holds audio to its own size cap", async () => {
		const huge = makeFile(
			"huge.mp3",
			"audio/mpeg",
			UPLOAD_KINDS.audio.maxBytes + 1,
		);

		expect(await partitionFiles([huge], ["audio"])).toEqual({
			accepted: [],
			rejected: [{ name: "huge.mp3", reason: "is over 20 MB" }],
		});
	});
});

describe("partitionFiles across kinds", () => {
	it("uploads each file as the kind it is", async () => {
		const still = makeFile("still.png", "image/png");
		const clip = makeFile("clip.mp4", "video/mp4");
		const song = makeFile("song.mp3", "audio/mpeg");

		expect(
			(await partitionFiles([still, clip, song], UploadKindSchema.options))
				.accepted,
		).toEqual([
			{ file: still, kind: "image" },
			{ file: clip, kind: "video" },
			{ file: song, kind: "audio" },
		]);
	});

	it("names every kind it takes when a file is none of them", async () => {
		const pdf = makeFile("script.pdf", "application/pdf");

		expect(
			(await partitionFiles([pdf], UploadKindSchema.options)).rejected,
		).toEqual([
			{ name: "script.pdf", reason: "is not an image, a video, or audio" },
		]);
	});

	it("holds each file to its own kind's size cap", async () => {
		const clip = makeFile("clip.mp4", "video/mp4", MAX_IMAGE_UPLOAD_BYTES + 1);

		expect(
			(await partitionFiles([clip], UploadKindSchema.options)).accepted,
		).toEqual([{ file: clip, kind: "video" }]);
	});
});

describe("font uploads", () => {
	const fontFile = (name: string, type: string, magic: number[]) => {
		const bytes = new Uint8Array(64);
		bytes.set(magic);
		return new File([bytes], name, { type });
	};

	it("types a font by its bytes, whatever type the browser reports", async () => {
		const ttf = fontFile("Kalam-Regular.ttf", "", [0, 1, 0, 0, 0]);
		const otf = fontFile("Mukta.otf", "application/x-font-otf", [
			...new TextEncoder().encode("OTTO"),
			0,
		]);

		const { accepted } = await await partitionFiles([ttf, otf], ["font"]);

		expect(
			accepted.map(({ file, kind }) => [file.name, file.type, kind]),
		).toEqual([
			["Kalam-Regular.ttf", "font/ttf", "font"],
			["Mukta.otf", "font/otf", "font"],
		]);
	});

	it("rejects a file named like a font that isn't one", async () => {
		const fake = makeFile("notes.ttf", "");

		expect((await partitionFiles([fake], ["font"])).rejected).toEqual([
			{ name: "notes.ttf", reason: "is not a font" },
		]);
	});

	it("lets the file picker offer font extensions", () => {
		expect(acceptedTypes(["font"]).split(",")).toEqual(
			expect.arrayContaining([".woff2", ".woff", ".ttf", ".otf"]),
		);
	});
});

describe("uploadPathname", () => {
	it("puts each file in its own folder under the upload path", () => {
		const first = uploadPathname("photo.png");

		expect(first).toMatch(UPLOAD_PATHNAME);
		expect(first).not.toBe(uploadPathname("photo.png"));
	});

	it.each([
		["../../etc/passwd", "passwd"],
		["C:\\Users\\me\\cat pic.png", "cat_pic.png"],
		["...hidden", "hidden"],
		["", "upload"],
	])("sanitizes %j to %j", (name, expected) => {
		const pathname = uploadPathname(name);

		expect(pathname).toMatch(UPLOAD_PATHNAME);
		expect(pathname.endsWith(`/${expected}`)).toBe(true);
	});
});
