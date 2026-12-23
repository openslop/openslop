import { describe, expect, it } from "vitest";
import {
	type AcceptedFile,
	type FileKind,
	UploadKindSchema,
	partitionFiles,
	UPLOAD_KINDS,
	UPLOAD_PATHNAME,
	uploadPathname,
} from "../upload-files";
import { makeVideo } from "./_video";

const MAX_IMAGE_UPLOAD_BYTES = UPLOAD_KINDS.image.maxBytes;

const ascii = (text: string) => [...new TextEncoder().encode(text)];

const HEADERS = {
	png: [
		0x89,
		0x50,
		0x4e,
		0x47,
		0x0d,
		0x0a,
		0x1a,
		0x0a,
		0,
		0,
		0,
		0x0d,
		...ascii("IHDR"),
	],
	webp: ascii("RIFF\0\0\0\0WEBP"),
	mp4: [0, 0, 0, 0x18, ...ascii("ftypisom")],
	mp3: [0xff, 0xfb, 0x90, 0x00],
	opus: ascii(`OggS${"\0".repeat(24)}OpusHead`),
	ttf: [0, 1, 0, 0, 0],
	otf: ascii("OTTO\0"),
	pdf: ascii("%PDF-1.7"),
	flv: [...ascii("FLV"), 0x01],
	svg: ascii("<svg xmlns='http://www.w3.org/2000/svg'/>"),
	text: ascii("hello"),
};

const makeFile = (
	name: string,
	header: number[],
	{ size = 64, type = "" } = {},
) => {
	const bytes = new Uint8Array(size);
	bytes.set(header);
	return new File([bytes], name, { type });
};

const summarize = ({ file, kind }: AcceptedFile<FileKind>) => [
	file.name,
	file.type,
	kind,
];

describe("partitionFiles", () => {
	it("accepts image files under the size cap", async () => {
		const png = makeFile("a.png", HEADERS.png);
		const webp = makeFile("b.webp", HEADERS.webp);

		const { accepted, rejected } = await partitionFiles([png, webp], ["image"]);

		expect(accepted.map(summarize)).toEqual([
			["a.png", "image/png", "image"],
			["b.webp", "image/webp", "image"],
		]);
		expect(rejected).toEqual([]);
	});

	it("types a file by its bytes, not its name or the browser's type", async () => {
		const png = makeFile("clip.mp4", HEADERS.png, { type: "video/mp4" });

		expect(
			(await partitionFiles([png], UploadKindSchema.options)).accepted.map(
				summarize,
			),
		).toEqual([["clip.mp4", "image/png", "image"]]);
	});

	it("rejects non-image files", async () => {
		const pdf = makeFile("script.pdf", HEADERS.pdf);

		expect(await partitionFiles([pdf], ["image"])).toEqual({
			accepted: [],
			rejected: [{ name: "script.pdf", reason: "is not an image" }],
		});
	});

	it("rejects image formats the export cannot decode", async () => {
		const svg = makeFile("logo.svg", HEADERS.svg, { type: "image/svg+xml" });

		expect(await partitionFiles([svg], ["image"])).toEqual({
			accepted: [],
			rejected: [{ name: "logo.svg", reason: "is not an image" }],
		});
	});

	it("rejects images over the size cap", async () => {
		const huge = makeFile("huge.png", HEADERS.png, {
			size: MAX_IMAGE_UPLOAD_BYTES + 1,
		});

		expect(await partitionFiles([huge], ["image"])).toEqual({
			accepted: [],
			rejected: [{ name: "huge.png", reason: "is over 10 MB" }],
		});
	});

	it("keeps the accepted files when only some are rejected", async () => {
		const ok = makeFile("ok.png", HEADERS.png);
		const bad = makeFile("bad.txt", HEADERS.text);

		const { accepted, rejected } = await partitionFiles(
			[ok, bad, ok],
			["image"],
		);

		expect(accepted.map(({ file }) => file.name)).toEqual(["ok.png", "ok.png"]);
		expect(rejected).toHaveLength(1);
	});

	it("treats a file exactly at the cap as acceptable", async () => {
		const exact = makeFile("exact.png", HEADERS.png, {
			size: MAX_IMAGE_UPLOAD_BYTES,
		});

		expect((await partitionFiles([exact], ["image"])).accepted).toHaveLength(1);
	});

	it("takes videos only as videos", async () => {
		const clip = makeFile("clip.mp4", HEADERS.mp4);
		const still = makeFile("still.png", HEADERS.png);

		const { accepted, rejected } = await partitionFiles(
			[clip, still],
			["video"],
		);

		expect(accepted.map(summarize)).toEqual([
			["clip.mp4", "video/mp4", "video"],
		]);
		expect(rejected).toEqual([{ name: "still.png", reason: "is not a video" }]);
	});

	it("holds videos to their own size cap", async () => {
		const big = makeFile("big.mp4", HEADERS.mp4, {
			size: MAX_IMAGE_UPLOAD_BYTES + 1,
		});
		const huge = makeFile("huge.mp4", HEADERS.mp4, {
			size: UPLOAD_KINDS.video.maxBytes + 1,
		});

		const { accepted, rejected } = await partitionFiles([big, huge], ["video"]);

		expect(accepted.map(({ file }) => file.name)).toEqual(["big.mp4"]);
		expect(rejected).toEqual([{ name: "huge.mp4", reason: "is over 500 MB" }]);
	});

	it("takes audio only as audio", async () => {
		const song = makeFile("song.mp3", HEADERS.mp3);
		const clip = makeFile("clip.mp4", HEADERS.mp4);

		const { accepted, rejected } = await partitionFiles(
			[song, clip],
			["audio"],
		);

		expect(accepted.map(summarize)).toEqual([
			["song.mp3", "audio/mpeg", "audio"],
		]);
		expect(rejected).toEqual([{ name: "clip.mp4", reason: "is not audio" }]);
	});

	it("takes an Ogg file that holds Opus as Ogg audio", async () => {
		const note = makeFile("note.ogg", HEADERS.opus);

		const { accepted } = await partitionFiles([note], ["audio"]);

		expect(accepted.map(summarize)).toEqual([
			["note.ogg", "audio/ogg", "audio"],
		]);
	});

	it("rejects formats that aren't popular, even when it knows them", async () => {
		const flv = makeFile("clip.flv", HEADERS.flv, { type: "video/x-flv" });

		expect((await partitionFiles([flv], ["video"])).rejected).toEqual([
			{ name: "clip.flv", reason: "is not a video" },
		]);
	});

	it("holds audio to its own size cap", async () => {
		const huge = makeFile("huge.mp3", HEADERS.mp3, {
			size: UPLOAD_KINDS.audio.maxBytes + 1,
		});

		expect(await partitionFiles([huge], ["audio"])).toEqual({
			accepted: [],
			rejected: [{ name: "huge.mp3", reason: "is over 20 MB" }],
		});
	});
});

describe("video codecs", () => {
	it.each(["mp4", "mp4 fast start", "mov"] as const)(
		"turns away HEVC in %s",
		async (format) => {
			const clip = await makeVideo("clip", "hevc", format);

			expect(await partitionFiles([clip], UploadKindSchema.options)).toEqual({
				accepted: [],
				rejected: [
					{
						name: "clip",
						reason: "uses HEVC. Export it as H.264 (MP4) and upload again.",
					},
				],
			});
		},
	);

	it.each([
		["avc", "mp4", "video/mp4"],
		["avc", "mov", "video/quicktime"],
		["vp9", "webm", "video/webm"],
		["av1", "mp4", "video/mp4"],
		["av1", "webm", "video/webm"],
	] as const)("takes %s in %s", async (codec, format, type) => {
		const clip = await makeVideo("clip", codec, format);

		expect(
			(await partitionFiles([clip], ["video"])).accepted.map(summarize),
		).toEqual([["clip", type, "video"]]);
	});

	it("keeps the other files when one can't be read", async () => {
		const emptyMoov = [0, 0, 0, 8, ...ascii("moov")];
		const damaged = makeFile("damaged.mp4", [
			...HEADERS.mp4,
			...Array<number>(12).fill(0),
			...emptyMoov,
		]);
		const avc = await makeVideo("export.mp4", "avc");

		const { accepted, rejected } = await partitionFiles(
			[damaged, avc],
			["video"],
		);

		expect(accepted.map(({ file }) => file.name)).toEqual(["export.mp4"]);
		expect(rejected).toEqual([
			{ name: "damaged.mp4", reason: "can't be read. It may be damaged." },
		]);
	});
});

describe("partitionFiles across kinds", () => {
	it("uploads each file as the kind it is", async () => {
		const still = makeFile("still.png", HEADERS.png);
		const clip = makeFile("clip.mp4", HEADERS.mp4);
		const song = makeFile("song.mp3", HEADERS.mp3);

		const { accepted } = await partitionFiles(
			[still, clip, song],
			UploadKindSchema.options,
		);

		expect(accepted.map(({ kind }) => kind)).toEqual([
			"image",
			"video",
			"audio",
		]);
	});

	it("names every kind it takes when a file is none of them", async () => {
		const pdf = makeFile("script.pdf", HEADERS.pdf);

		expect(
			(await partitionFiles([pdf], UploadKindSchema.options)).rejected,
		).toEqual([
			{ name: "script.pdf", reason: "is not an image, a video, or audio" },
		]);
	});

	it("holds each file to its own kind's size cap", async () => {
		const clip = makeFile("clip.mp4", HEADERS.mp4, {
			size: MAX_IMAGE_UPLOAD_BYTES + 1,
		});

		expect(
			(await partitionFiles([clip], UploadKindSchema.options)).accepted.map(
				({ kind }) => kind,
			),
		).toEqual(["video"]);
	});
});

describe("font uploads", () => {
	it("types a font by its bytes, whatever type the browser reports", async () => {
		const ttf = makeFile("Kalam-Regular.ttf", HEADERS.ttf);
		const otf = makeFile("Mukta.otf", HEADERS.otf, {
			type: "application/x-font-otf",
		});

		const { accepted } = await partitionFiles([ttf, otf], ["font"]);

		expect(accepted.map(summarize)).toEqual([
			["Kalam-Regular.ttf", "font/ttf", "font"],
			["Mukta.otf", "font/otf", "font"],
		]);
	});

	it("rejects a file named like a font that isn't one", async () => {
		const fake = makeFile("notes.ttf", HEADERS.text);

		expect((await partitionFiles([fake], ["font"])).rejected).toEqual([
			{ name: "notes.ttf", reason: "is not a font" },
		]);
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
