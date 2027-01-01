import { beforeEach, describe, expect, it, vi } from "vitest";
import { BYTEPLUS_IMAGE_MODELS } from "@/lib/connectors/image/byteplus/models";
import { BytePlusImage } from "../image/byteplus";
import { spyBundleStore } from "./_bundle-store";

const GENERATIONS =
	"https://ark.ap-southeast.bytepluses.com/api/v3/images/generations";
const SEEDREAM = BYTEPLUS_IMAGE_MODELS["Seedream 5.5"].id;
const PICTURE = "https://ark.media/out.png";

type Call = { url: string; body?: Record<string, unknown> };

let calls: Call[] = [];
let answer: () => Response;

beforeEach(() => {
	calls = [];
	answer = () => Response.json({ data: [{ url: PICTURE }] });
	vi.stubGlobal(
		"fetch",
		vi.fn(async (url: RequestInfo | URL, init?: RequestInit) => {
			calls.push({
				url: String(url),
				body: init?.body ? JSON.parse(String(init.body)) : undefined,
			});
			return answer();
		}),
	);
});

const { upload } = spyBundleStore();

const generate = (params: Record<string, unknown> = {}) =>
	new BytePlusImage("ark-key").generate({
		prompt: "a lighthouse at dusk",
		model: SEEDREAM,
		...params,
	});

describe("BytePlusImage", () => {
	it("generates a PNG at the model's size, with the key and no watermark", async () => {
		await generate();

		expect(calls[0]).toEqual({
			url: GENERATIONS,
			body: {
				model: SEEDREAM,
				prompt: "a lighthouse at dusk",
				size: "1920x1080",
				output_format: "png",
				watermark: false,
			},
		});
		const init = vi.mocked(fetch).mock.calls[0]?.[1];
		expect(new Headers(init?.headers).get("authorization")).toBe(
			"Bearer ark-key",
		);
	});

	it("stores the picture ModelArk returns", async () => {
		await generate();

		expect(upload).toHaveBeenCalledWith(
			"image",
			"byteplus",
			[
				{
					key: "image",
					filename: "output.png",
					contentType: "image/png",
					url: PICTURE,
				},
			],
			undefined,
		);
	});

	it("asks for a JPEG when one is chosen, and stores it as one", async () => {
		await generate({ format: "jpg" });

		expect(calls[0]?.body?.output_format).toBe("jpeg");
		expect(upload).toHaveBeenCalledWith(
			"image",
			"byteplus",
			[
				{
					key: "image",
					filename: "output.jpg",
					contentType: "image/jpeg",
					url: PICTURE,
				},
			],
			undefined,
		);
	});

	it("names its cast as images in the prompt and sends them before other references", async () => {
		await generate({
			prompt: "{{Sol}} hands {{Mira}} a lantern",
			characterAssets: [
				{ name: "Sol", avatarUrl: "https://img/Sol.png" },
				{ name: "Mira", avatarUrl: "https://img/Mira.png" },
			],
			referenceImages: ["https://img/lantern.png"],
		});

		expect(calls[0]?.body).toMatchObject({
			prompt: "Image 1 hands Image 2 a lantern",
			image: [
				"https://img/Sol.png",
				"https://img/Mira.png",
				"https://img/lantern.png",
			],
		});
	});

	it("keeps to Seedream's ten references, its cast first", async () => {
		const urls = (kind: string, count: number) =>
			Array.from({ length: count }, (_, i) => `https://img/${kind}${i}.png`);
		const cast = urls("cast", 8);

		await generate({
			characterAssets: cast.map((avatarUrl, i) => ({
				name: `C${i}`,
				avatarUrl,
			})),
			referenceImages: urls("reference", 4),
		});

		expect(calls[0]?.body?.image).toEqual([...cast, ...urls("reference", 2)]);
	});

	it("prices a bigger picture higher, and each reference the same", async () => {
		const cost = async (params: Record<string, unknown>) =>
			(await generate(params)).costUsd;
		const [fullHd, qhd, uhd, oneRef, twoRefs] = await Promise.all([
			cost({ resolution: "1080p" }),
			cost({ resolution: "1440p" }),
			cost({ width: 3840, height: 2160 }),
			cost({ referenceImages: ["a"] }),
			cost({ referenceImages: ["a", "b"] }),
		]);

		expect(fullHd).toBeLessThan(qhd);
		expect(qhd).toBeLessThan(uhd);
		expect(twoRefs - fullHd).toBeCloseTo(2 * (oneRef - fullHd));
	});

	it("names ModelArk's complaint when the image failed", async () => {
		answer = () =>
			Response.json({
				data: [{ error: { message: "The prompt was flagged." } }],
			});

		await expect(generate()).rejects.toThrow(
			"BytePlus: The prompt was flagged.",
		);
		expect(upload).not.toHaveBeenCalled();
	});

	it("names ModelArk's complaint when it refuses the request", async () => {
		answer = () =>
			Response.json(
				{ error: { code: "InvalidParameter", message: "size too small" } },
				{ status: 400 },
			);

		await expect(generate()).rejects.toThrow("BytePlus: size too small");
	});
});
