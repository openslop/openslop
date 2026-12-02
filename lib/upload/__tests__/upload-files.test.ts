import { describe, expect, it } from "vitest";
import {
	UploadKindSchema,
	acceptedTypes,
	contentTypeOf,
	partitionFiles,
	UPLOAD_KINDS,
	UPLOAD_PATHNAME,
	uploadPathname,
} from "../upload-files";

const MAX_IMAGE_UPLOAD_BYTES = UPLOAD_KINDS.image.maxBytes;

const makeFile = (name: string, type: string, size = 1) =>
	new File([new Uint8Array(size)], name, { type });

describe("partitionFiles", () => {
	it("accepts image files under the size cap", () => {
		const png = makeFile("a.png", "image/png");
		const webp = makeFile("b.webp", "image/webp");

		expect(partitionFiles([png, webp], ["image"])).toEqual({
			accepted: [
				{ file: png, kind: "image" },
				{ file: webp, kind: "image" },
			],
			rejected: [],
		});
	});

	it("rejects non-image files", () => {
		const pdf = makeFile("script.pdf", "application/pdf");

		expect(partitionFiles([pdf], ["image"])).toEqual({
			accepted: [],
			rejected: [{ name: "script.pdf", reason: "is not an image" }],
		});
	});

	it("rejects image formats the export cannot decode", () => {
		const svg = makeFile("logo.svg", "image/svg+xml");

		expect(partitionFiles([svg], ["image"])).toEqual({
			accepted: [],
			rejected: [{ name: "logo.svg", reason: "is not an image" }],
		});
	});

	it("rejects images over the size cap", () => {
		const huge = makeFile("huge.png", "image/png", MAX_IMAGE_UPLOAD_BYTES + 1);

		expect(partitionFiles([huge], ["image"])).toEqual({
			accepted: [],
			rejected: [{ name: "huge.png", reason: "is over 10 MB" }],
		});
	});

	it("keeps the accepted files when only some are rejected", () => {
		const ok = makeFile("ok.png", "image/png");
		const bad = makeFile("bad.txt", "text/plain");

		const { accepted, rejected } = partitionFiles([ok, bad, ok], ["image"]);

		expect(accepted.map(({ file }) => file)).toEqual([ok, ok]);
		expect(rejected).toHaveLength(1);
	});

	it("treats a file exactly at the cap as acceptable", () => {
		const exact = makeFile("exact.png", "image/png", MAX_IMAGE_UPLOAD_BYTES);

		expect(partitionFiles([exact], ["image"]).accepted).toEqual([
			{ file: exact, kind: "image" },
		]);
	});

	it("takes videos only as videos", () => {
		const clip = makeFile("clip.mp4", "video/mp4");
		const still = makeFile("still.png", "image/png");

		expect(partitionFiles([clip, still], ["video"])).toEqual({
			accepted: [{ file: clip, kind: "video" }],
			rejected: [{ name: "still.png", reason: "is not a video" }],
		});
	});

	it("holds videos to their own size cap", () => {
		const big = makeFile("big.mp4", "video/mp4", MAX_IMAGE_UPLOAD_BYTES + 1);
		const huge = makeFile(
			"huge.mp4",
			"video/mp4",
			UPLOAD_KINDS.video.maxBytes + 1,
		);

		expect(partitionFiles([big, huge], ["video"])).toEqual({
			accepted: [{ file: big, kind: "video" }],
			rejected: [{ name: "huge.mp4", reason: "is over 500 MB" }],
		});
	});

	it("takes audio only as audio", () => {
		const song = makeFile("song.mp3", "audio/mpeg");
		const clip = makeFile("clip.mp4", "video/mp4");

		expect(partitionFiles([song, clip], ["audio"])).toEqual({
			accepted: [{ file: song, kind: "audio" }],
			rejected: [{ name: "clip.mp4", reason: "is not audio" }],
		});
	});

	it("holds audio to its own size cap", () => {
		const huge = makeFile(
			"huge.mp3",
			"audio/mpeg",
			UPLOAD_KINDS.audio.maxBytes + 1,
		);

		expect(partitionFiles([huge], ["audio"])).toEqual({
			accepted: [],
			rejected: [{ name: "huge.mp3", reason: "is over 20 MB" }],
		});
	});
});

describe("partitionFiles across kinds", () => {
	it("uploads each file as the kind it is", () => {
		const still = makeFile("still.png", "image/png");
		const clip = makeFile("clip.mp4", "video/mp4");
		const song = makeFile("song.mp3", "audio/mpeg");

		expect(
			partitionFiles([still, clip, song], UploadKindSchema.options).accepted,
		).toEqual([
			{ file: still, kind: "image" },
			{ file: clip, kind: "video" },
			{ file: song, kind: "audio" },
		]);
	});

	it("names every kind it takes when a file is none of them", () => {
		const pdf = makeFile("script.pdf", "application/pdf");

		expect(partitionFiles([pdf], UploadKindSchema.options).rejected).toEqual([
			{ name: "script.pdf", reason: "is not an image, a video, or audio" },
		]);
	});

	it("holds each file to its own kind's size cap", () => {
		const clip = makeFile("clip.mp4", "video/mp4", MAX_IMAGE_UPLOAD_BYTES + 1);

		expect(partitionFiles([clip], UploadKindSchema.options).accepted).toEqual([
			{ file: clip, kind: "video" },
		]);
	});
});

describe("font uploads", () => {
	it("takes a font by its extension, whatever type the browser reports", () => {
		const ttf = makeFile("Kalam-Regular.ttf", "");
		const otf = makeFile("Mukta.OTF", "application/x-font-otf");

		expect(partitionFiles([ttf, otf], ["font"]).accepted).toEqual([
			{ file: ttf, kind: "font" },
			{ file: otf, kind: "font" },
		]);
		expect(contentTypeOf("font", ttf)).toBe("font/ttf");
		expect(contentTypeOf("font", otf)).toBe("font/otf");
	});

	it("rejects a file that is not a font", () => {
		const png = makeFile("a.png", "image/png");

		expect(partitionFiles([png], ["font"]).rejected).toEqual([
			{ name: "a.png", reason: "is not a font" },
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
