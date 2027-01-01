import { describe, expect, it } from "vitest";
import { createDimensionsPlugin } from "@/lib/connectors/plugins/dimensions";
import { createCanvasElement } from "@/lib/canvas/create-canvas-element";
import { projectSettings } from "@/lib/generation/__tests__/_context";
import { runBeforeGenerate } from "../plugins";
import { pluginCtx, readsOf } from "./_plugin-ctx";

const SEEDANCE = { provider: "runware", model: "Seedance 2.6 Flash" } as const;
const MUSE_IMAGE = { provider: "openslop", model: "Muse Image" } as const;
const image = createCanvasElement("image", { id: "i1" });
const portraitSettings = projectSettings({ aspectRatio: "9:16" });
const portrait = pluginCtx({
	reads: readsOf(createDimensionsPlugin("image"), image, [], portraitSettings),
});

describe("createDimensionsPlugin", () => {
	it.each([
		[
			"an image that names none at its model's default",
			"image",
			MUSE_IMAGE,
			{ resolution: "1152p", width: 1152, height: 2048 },
		],
		[
			"another image model at its own default",
			"image",
			{ provider: "openslop", model: "Seedream 5 Lite" },
			{ resolution: "1440p", width: 1440, height: 2560 },
		],
		[
			"a video at the resolution it names",
			"video",
			{ model: "Seedance 2.6", resolution: "1080p" },
			{ resolution: "1080p", width: 1080, height: 1920 },
		],
		[
			"a video that names none at its model's default",
			"video",
			{},
			{ resolution: "720p", width: 720, height: 1280 },
		],
		[
			"a 1080p-only video that names none at 1080p",
			"video",
			{ model: "Kling 3 Omni Pro" },
			{ resolution: "1080p", width: 1080, height: 1920 },
		],
	] as const)("sizes %s", async (_, type, named, size) => {
		const params = { ...SEEDANCE, prompt: "a cat", ...named };
		await expect(
			runBeforeGenerate([createDimensionsPlugin(type)], params, portrait),
		).resolves.toEqual({ ...params, ...size });
	});

	it("records the aspect ratio, so changing it stales the result", () => {
		expect(
			readsOf(createDimensionsPlugin("image"), image, [], portraitSettings),
		).toEqual({ "the aspect ratio": "9:16" });
	});
});
