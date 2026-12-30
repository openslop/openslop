import { describe, expect, it } from "vitest";
import { z } from "zod";
import { blobStore } from "@/lib/blob";
import {
	AUDIO_FIELDS,
	bodySchema,
	byokModel,
	hostedModel,
	MUSIC_FIELDS,
	STT_FIELDS,
	VIDEO_FIELDS,
} from "../generation-schema";

const STORE = "https://assets.test";
blobStore.url = STORE;

describe("bodySchema with a hosted model", () => {
	const schema = bodySchema(hostedModel("image"), {});

	it("takes the model alone and records the provider as ours", () => {
		expect(schema.parse({ prompt: "a cat", model: "Seedream 5 Lite" })).toEqual(
			{
				prompt: "a cat",
				provider: "openslop",
				model: "Seedream 5 Lite",
			},
		);
	});

	it("requires a model", () => {
		expect(schema.safeParse({ prompt: "a cat" }).success).toBe(false);
	});

	it("refuses an empty prompt", () => {
		expect(
			schema.safeParse({ prompt: "", model: "Seedream 5 Lite" }).success,
		).toBe(false);
	});

	it("refuses a model only another provider serves", () => {
		expect(
			bodySchema(hostedModel("video"), {}).safeParse({
				prompt: "a cat",
				model: "Kling 3 Omni Pro",
			}).success,
		).toBe(false);
	});

	it("refuses a caller claiming another provider", () => {
		expect(
			schema.safeParse({
				prompt: "a cat",
				provider: "runware",
				model: "Seedream 5 Lite",
			}).success,
		).toBe(false);
	});
});

describe("bodySchema with BYOK models", () => {
	const schema = bodySchema(byokModel("image"), {});

	it("takes the provider and model pair as named", () => {
		expect(
			schema.parse({
				prompt: "a cat",
				provider: "runware",
				model: "Seedream 5 Lite",
			}),
		).toEqual({
			prompt: "a cat",
			provider: "runware",
			model: "Seedream 5 Lite",
		});
	});

	it("refuses a model the named provider does not serve", () => {
		expect(
			schema.safeParse({
				prompt: "a cat",
				provider: "runware",
				model: "Midjourney 7",
			}).success,
		).toBe(false);
	});
});

describe("video fields", () => {
	const schema = bodySchema(hostedModel("video"), VIDEO_FIELDS);
	const video = (fields: Record<string, unknown>) =>
		schema.safeParse({
			prompt: "they talk",
			model: "Kling 3 Omni",
			...fields,
		});

	it("takes named characters, with avatars and voices", () => {
		const characterAssets = [
			{
				name: "Sol",
				avatarUrl: "https://img/sol.png",
				voice: {
					url: `${STORE}/assets/preview/voice/sol/audio`,
					durationSec: 6,
				},
			},
			{ name: "Mira" },
		];

		expect(video({ characterAssets }).data).toMatchObject({ characterAssets });
	});

	it("takes the start frame, the frames to continue from and the reference images", () => {
		const images = {
			frameImage: "https://img/start.png",
			continuityFrames: ["https://img/last.png"],
			referenceImages: ["https://img/style.png"],
		};

		expect(video(images).data).toMatchObject(images);
	});

	it("refuses a character whose avatar is not an image source", () => {
		expect(
			video({ characterAssets: [{ name: "Sol", avatarUrl: "not a url" }] })
				.success,
		).toBe(false);
	});

	it("refuses a character whose voice is outside our store", () => {
		const voice = { url: "https://audio/sol.mp3", durationSec: 6 };
		expect(
			video({ characterAssets: [{ name: "Sol", voice }] }).error?.issues[0]
				?.message,
		).toBe("A character voice must be a file in our store");
	});
});

describe("sized request fields", () => {
	const schema = z.object(VIDEO_FIELDS);

	it("takes numbers and numeric strings", () => {
		expect(schema.parse({ width: 1280, height: "720", duration: "8" })).toEqual(
			{ width: 1280, height: 720, duration: 8 },
		);
	});

	it("leaves an unnamed field unset", () => {
		expect(schema.parse({})).toEqual({});
	});

	it.each([
		["zero", 0],
		["negative", -1],
		["empty string", ""],
		["non-numeric", "abc"],
	])("refuses a %s size", (_label, value) => {
		expect(schema.safeParse({ width: value }).success).toBe(false);
		expect(schema.safeParse({ duration: value }).success).toBe(false);
	});
});

describe("durationSeconds", () => {
	const schema = z.object(AUDIO_FIELDS);

	it("takes a positive number", () => {
		expect(schema.parse({ durationSeconds: 30 })).toEqual({
			durationSeconds: 30,
		});
	});

	it.each([
		["zero", 0],
		["negative", -1],
		["string", "30"],
	])("refuses a %s", (_label, value) => {
		expect(schema.safeParse({ durationSeconds: value }).success).toBe(false);
	});
});

describe("music fields", () => {
	const music = (fields: Record<string, string>) =>
		bodySchema(hostedModel("music"), MUSIC_FIELDS).safeParse({
			prompt: "a ballad about the sea",
			model: "Eleven Music v2.5",
			...fields,
		});

	it.each(["true", "false"])("takes vocals %j on music", (vocals) => {
		expect(music({ vocals }).data?.vocals).toBe(vocals);
	});

	it("takes lyrics as written", () => {
		const lyrics = "Morning light\nSoftly the world begins";
		expect(music({ lyrics }).data?.lyrics).toBe(lyrics);
	});
});

describe("STT fields", () => {
	const schema = bodySchema(hostedModel("captions"), STT_FIELDS);
	const stt = (mediaUrl: unknown) =>
		schema.safeParse({ model: "Scribe v3", mediaUrl });

	it("takes a clip from our store, with no prompt", () => {
		const mediaUrl = `${STORE}/assets/upload/user/abc/clip.mp4`;
		expect(stt(mediaUrl).data).toMatchObject({ prompt: "", mediaUrl });
	});

	it.each([
		"http://169.254.169.254/latest/meta-data",
		"https://assets.test.evil.com/assets/video/mock/1/video.mp4",
		`${STORE}/other/clip.mp4`,
	])("refuses to transcribe media outside our store: %s", (mediaUrl) => {
		expect(stt(mediaUrl).error?.issues[0]?.message).toBe(
			"mediaUrl must be a file in our store",
		);
	});

	it("refuses media that is not a URL", () => {
		expect(stt("clip.mp4").error?.issues[0]?.message).toBe(
			"mediaUrl must be an HTTP(S) URL",
		);
	});
	it("takes the language spoken, and refuses one we don't offer", () => {
		const mediaUrl = `${STORE}/assets/upload/user/abc/clip.mp4`;
		const heard = (language: string) =>
			schema.safeParse({ model: "Scribe v3", mediaUrl, language });

		expect(heard("hi").data?.language).toBe("hi");
		expect(heard("auto").success).toBe(false);
	});
});
