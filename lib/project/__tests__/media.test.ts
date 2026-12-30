import { describe, expect, it } from "vitest";
import {
	findMedia,
	isUploaded,
	toMediaItems,
	uploadedMedia,
	type MediaItem,
} from "../media";

const upload = (name: string, kind: MediaItem["kind"] = "image") => ({
	kind,
	name,
	url: `https://blob/${name}`,
});

describe("toMediaItems", () => {
	it("names each item after its file, without the extension", () => {
		expect(toMediaItems([], [upload("Beach Sunset.png")])).toEqual([
			{
				name: "beach-sunset",
				kind: "image",
				url: "https://blob/Beach Sunset.png",
				createdAt: expect.any(String),
			},
		]);
	});

	it("numbers a name already in the media", () => {
		const media = toMediaItems([], [upload("cat.png")]);

		expect(
			toMediaItems(media, [upload("cat.jpg"), upload("cat.webp")]).map(
				({ name }) => name,
			),
		).toEqual(["cat-2", "cat-3"]);
	});

	it("falls back to the kind when the file name has no words", () => {
		expect(toMediaItems([], [upload(".mp3", "audio")])[0]?.name).toBe("audio");
	});

	it("preserves costUsd when provided and leaves it unset for uploads", () => {
		expect(toMediaItems([], [{ ...upload("gen.png"), costUsd: 0.05 }])).toEqual(
			[
				{
					name: "gen",
					kind: "image",
					url: "https://blob/gen.png",
					createdAt: expect.any(String),
					costUsd: 0.05,
				},
			],
		);
		expect(toMediaItems([], [upload("upload.png")])[0].costUsd).toBeUndefined();
	});
});

describe("findMedia", () => {
	const media = [
		upload("old-sky"),
		upload("sky-blue"),
		upload("sky-song", "audio"),
		upload("sky-clip", "video"),
		upload("blue-sky"),
	];
	const names = (
		query: string,
		kinds: readonly MediaItem["kind"][] = ["image"],
	) => findMedia(media, kinds, query).map(({ name }) => name);

	it("lists every item of the kind, newest first, for an empty query", () => {
		expect(names(" ")).toEqual(["blue-sky", "sky-blue", "old-sky"]);
	});

	it("lists every item of multiple kinds, newest first, for an empty query", () => {
		expect(names(" ", ["image", "video", "audio"])).toEqual([
			"blue-sky",
			"sky-clip",
			"sky-song",
			"sky-blue",
			"old-sky",
		]);
		expect(names(" ", ["image", "audio"])).toEqual([
			"blue-sky",
			"sky-song",
			"sky-blue",
			"old-sky",
		]);
	});

	it("ranks a name starting with the query above one merely holding it", () => {
		expect(names("sky")).toEqual(["sky-blue", "blue-sky", "old-sky"]);
		expect(names("sky", ["image", "video", "audio"])).toEqual([
			"sky-clip",
			"sky-song",
			"sky-blue",
			"blue-sky",
			"old-sky",
		]);
	});

	it("finds a file by the name it was uploaded with", () => {
		const uploaded = toMediaItems([], [upload("Beach Sunset.png")]);

		expect(findMedia(uploaded, ["image"], "Beach Sunset")).toEqual(uploaded);
	});

	it("matches letters in order", () => {
		expect(names("blsk")).toEqual(["blue-sky"]);
	});
});

describe("isUploaded", () => {
	it("is true only for a URL the user uploaded", () => {
		const media = [
			{ ...upload("mine.png"), uploaded: true },
			upload("generated.png"),
		];

		expect(isUploaded(media, "https://blob/mine.png")).toBe(true);
		expect(isUploaded(media, "https://blob/generated.png")).toBe(false);
		expect(isUploaded(media, "https://blob/elsewhere.png")).toBe(false);
	});
});

describe("uploadedMedia", () => {
	const media = toMediaItems(
		[],
		[upload("theme.mp3", "audio"), upload("cover.png")],
	);

	it("refuses a library file of another kind, naming both", () => {
		expect(() =>
			uploadedMedia(media, "https://blob/theme.mp3", "image"),
		).toThrow("theme is audio, not an image.");
	});

	it("takes a library file of the kind asked for as its record", () => {
		expect(uploadedMedia(media, "https://blob/cover.png", "image")).toBe(
			media[1],
		);
	});

	it("takes a stored file outside the library as itself", () => {
		const url = "https://blob/elsewhere.mp4";
		expect(uploadedMedia(media, url, "image")).toEqual({ kind: "image", url });
	});
});
