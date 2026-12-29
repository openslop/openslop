import { beforeEach, describe, expect, it, vi } from "vitest";

const mockDisconnect = vi.fn();
const mockImageInference = vi.fn();

vi.mock("@runware/sdk-js", () => ({
	Runware: class {
		constructor() {
			return {
				imageInference: mockImageInference,
				disconnect: mockDisconnect,
			};
		}
	},
}));

import { RUNWARE_IMAGE_MODELS } from "@/lib/connectors/image/runware/models";
import { RunwareImage } from "../image/runware";
import { spyBundleStore } from "./_bundle-store";

const MODEL = "bytedance:seedream@5.0-lite";
const SUNBURST = "openai:gpt-image@2.6-sunburst";

describe("RunwareImage", () => {
	const { upload } = spyBundleStore();

	beforeEach(() => {
		mockImageInference.mockResolvedValue([
			{ imageBase64Data: "abc", cost: 0.02 },
		]);
	});

	it("generates an image with defaults", async () => {
		const provider = new RunwareImage("test-key");
		const result = await provider.generate({ prompt: "a cat", model: MODEL });

		expect(result.output.result.image).toBe("output.jpg");
		expect(mockImageInference).toHaveBeenCalledWith({
			positivePrompt: "a cat",
			model: MODEL,
			width: 2560,
			height: 1440,
			outputType: "base64Data",
			outputFormat: "JPG",
			numberResults: 1,
			includeCost: true,
		});
		expect(mockDisconnect).toHaveBeenCalled();
	});

	it("points each character at its avatar by position, avatars ahead of the other reference images", async () => {
		await new RunwareImage("test-key").generate({
			prompt: "{{Red}} hands {{Wolf}} a cup and {{Granny}} smiles",
			model: MODEL,
			characterAssets: [
				{ name: "Red", avatarUrl: "https://img/red.png" },
				{ name: "Granny", voice: { url: "https://a/g.mp3", durationSec: 3 } },
				{ name: "Wolf", avatarUrl: "https://img/wolf.png" },
			],
			referenceImages: ["https://img/style.png"],
		});

		expect(mockImageInference).toHaveBeenCalledWith(
			expect.objectContaining({
				positivePrompt: "Image 1 hands Image 2 a cup and Granny smiles",
				inputs: {
					referenceImages: [
						"https://img/red.png",
						"https://img/wolf.png",
						"https://img/style.png",
					],
				},
			}),
		);
	});

	it("sends no more reference images than the model's catalog entry takes", async () => {
		const { id, maxReferenceImages } = RUNWARE_IMAGE_MODELS["Grok Imagine 2.0"];
		const pictures = Array.from(
			{ length: maxReferenceImages + 3 },
			(_, i) => `https://img/${i}.png`,
		);

		await new RunwareImage("test-key").generate({
			prompt: "a cat",
			model: id,
			referenceImages: pictures,
		});

		expect(mockImageInference.mock.lastCall?.[0].inputs).toEqual({
			referenceImages: pictures.slice(0, maxReferenceImages),
		});
	});

	it("stores the picture itself, decoded from Runware's base64", async () => {
		mockImageInference.mockResolvedValue([
			{ imageBase64Data: "aGVsbG8=", cost: 0.02 },
		]);

		await new RunwareImage("test-key").generate({
			prompt: "a cat",
			model: MODEL,
		});

		expect(upload.mock.calls[0]?.[2]).toEqual([
			expect.objectContaining({ data: Buffer.from("hello") }),
		]);
	});

	it("asks for the format it labels the bytes with", async () => {
		await new RunwareImage("test-key").generate({
			prompt: "a cat",
			model: MODEL,
			format: "webp",
		});

		expect(mockImageInference).toHaveBeenCalledWith(
			expect.objectContaining({ outputFormat: "WEBP" }),
		);
		expect(upload).toHaveBeenCalledWith(
			"image",
			"runware",
			[
				expect.objectContaining({
					filename: "output.webp",
					contentType: "image/webp",
				}),
			],
			undefined,
		);
	});

	it("asks GPT Image 2.6 for an SVG and stores it as one", async () => {
		await new RunwareImage("test-key").generate({
			prompt: "a logo",
			model: SUNBURST,
			format: "svg",
		});

		expect(mockImageInference).toHaveBeenCalledWith(
			expect.objectContaining({ outputFormat: "SVG" }),
		);
		expect(upload).toHaveBeenCalledWith(
			"image",
			"runware",
			[
				expect.objectContaining({
					filename: "output.svg",
					contentType: "image/svg+xml",
				}),
			],
			undefined,
		);
	});

	it("asks GPT Image 2.6 for a GIF small enough for Runware and stores it as one", async () => {
		await new RunwareImage("test-key").generate({
			prompt: "a waving flag",
			model: SUNBURST,
			format: "gif",
			width: 1440,
			height: 2560,
		});

		expect(mockImageInference).toHaveBeenCalledWith(
			expect.objectContaining({ outputFormat: "GIF", width: 528, height: 960 }),
		);
		expect(upload).toHaveBeenCalledWith(
			"image",
			"runware",
			[
				expect.objectContaining({
					filename: "output.gif",
					contentType: "image/gif",
				}),
			],
			undefined,
		);
	});

	it("sizes a model at its own default resolution", async () => {
		await new RunwareImage("test-key").generate({
			prompt: "sunset",
			model: "meta:muse@image",
		});

		expect(mockImageInference).toHaveBeenCalledWith(
			expect.objectContaining({ width: 2048, height: 1152 }),
		);
	});

	it("fails on a resolution the model cannot render", async () => {
		await expect(
			new RunwareImage("test-key").generate({
				prompt: "sunset",
				model: "meta:muse@image",
				resolution: "1440p",
			}),
		).rejects.toThrow("meta:muse@image cannot render 1440p");
		expect(mockImageInference).not.toHaveBeenCalled();
	});

	it("throws when no image data returned", async () => {
		mockImageInference.mockResolvedValue([{}]);

		const provider = new RunwareImage("test-key");
		await expect(
			provider.generate({ prompt: "test", model: MODEL }),
		).rejects.toThrow("No image data returned");
		expect(mockDisconnect).toHaveBeenCalled();
	});

	it("throws and disconnects when inference fails", async () => {
		mockImageInference.mockRejectedValue(new Error("API error"));

		const provider = new RunwareImage("test-key");
		await expect(
			provider.generate({ prompt: "test", model: MODEL }),
		).rejects.toThrow("API error");
		expect(mockDisconnect).toHaveBeenCalled();
	});

	it("hands back what Runware charged for the image", async () => {
		mockImageInference.mockResolvedValue([
			{ imageBase64Data: "abc", cost: 0.05 },
		]);

		const { costUsd } = await new RunwareImage("test-key").generate({
			prompt: "a cat",
			model: MODEL,
		});

		expect(costUsd).toBe(0.05);
	});

	it("fails loudly when Runware reports no cost", async () => {
		mockImageInference.mockResolvedValue([{ imageBase64Data: "abc" }]);

		await expect(
			new RunwareImage("test-key").generate({ prompt: "a cat", model: MODEL }),
		).rejects.toThrow("No image cost returned");
	});
});
