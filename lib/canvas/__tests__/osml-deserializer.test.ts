import { describe, expect, it } from "vitest";
import { getElementText, serializeOSMLWithScenes } from "../osml-serializer";
import { SCENE_TYPE } from "../types";
import { element, stored } from "./_assets";
import { scene } from "./_fixtures";
import { isAssetElement } from "../guards";
import { isScene } from "../scenes";
import { getPromptText } from "@/lib/generation/inputs";
import { deserializeWithScenes, splitScenes } from "../osml-deserializer";
import { flatAttributes } from "../element-attributes";

const scenesOf = (...args: Parameters<typeof deserializeWithScenes>) =>
	deserializeWithScenes(...args).filter(isScene);

describe("splitScenes", () => {
	it("returns empty for empty input", () => {
		expect(splitScenes("")).toEqual([]);
		expect(splitScenes("   ")).toEqual([]);
	});

	it("splits a multi-scene OSML string", () => {
		const osml = `--- Scene 1 ---\n<image id="a"></image>\n--- Scene 2 ---\n<speech id="b">hi</speech>`;
		const parts = splitScenes(osml);
		expect(parts).toHaveLength(2);
		expect(parts[0]).toContain('<image id="a"></image>');
		expect(parts[1]).toContain("<speech");
	});
});

describe("deserializeWithScenes", () => {
	it("returns [] for empty input", () => {
		expect(deserializeWithScenes("")).toEqual([]);
	});

	it("names scenes with the given id factory", () => {
		const scenes = scenesOf(
			"<speech>a</speech>\n--- Scene 2 ---\n<speech>b</speech>",
			undefined,
			(index) => `scene-${index}`,
		);

		expect(scenes.map(({ id }) => id)).toEqual(["scene-0", "scene-1"]);
	});

	it("keeps tags the canvas does not know out of the document", () => {
		expect(scenesOf("<unknown>x</unknown><speech>hello</speech>")).toEqual([
			expect.objectContaining({
				children: [expect.objectContaining({ type: "speech" })],
			}),
		]);
	});

	it("puts the assets ahead of the scenes, wherever the script wrote them", () => {
		const nodes = deserializeWithScenes(
			[
				'<asset_style id="style">noir</asset_style>',
				"<speech>a</speech>",
				"--- Scene 2 ---",
				'<asset_avatar id="ada" name="Ada" provider="runware" model="Seedream 5 Lite">tall</asset_avatar>',
				"<speech>b</speech>",
			].join("\n"),
		);

		expect(nodes.map((node) => node.type)).toEqual([
			"asset_style",
			"asset_avatar",
			SCENE_TYPE,
			SCENE_TYPE,
		]);
		const avatar = nodes[1];
		expect(avatar).toMatchObject({
			id: "ada",
			generationAttributes: {
				name: "Ada",
				provider: "runware",
				model: "Seedream 5 Lite",
			},
		});
		expect(isAssetElement(avatar) && getPromptText(avatar)).toBe("tall");
		expect(
			scenesOf(
				'<asset_avatar name="Ada">tall</asset_avatar><speech>b</speech>',
			)[0]?.children,
		).toHaveLength(1);
	});

	it("makes no scene of a script that holds only assets", () => {
		const nodes = deserializeWithScenes(
			'<asset_style>noir</asset_style>\n--- Scene 1 ---\n<asset_references images="a.png"></asset_references>',
		);

		expect(nodes.map((node) => node.type)).toEqual([
			"asset_style",
			"asset_references",
		]);
	});

	it("round-trips assets through serializeOSMLWithScenes", () => {
		const osml = [
			'<asset_style id="a1">noir &amp; "moody"</asset_style>',
			'<asset_voice id="a2" provider="openslop" model="Sonic 3.6" name="Narrator" gender="feminine"></asset_voice>',
			'<asset_avatar id="a3" resolution="1440p" format="jpg" name="Ada &lt;the first&gt;" provider="openslop" model="Seedream 5 Lite">tall</asset_avatar>',
			'<asset_voice id="a4" provider="openslop" model="Sonic 3.6" name="Ada &lt;the first&gt;"></asset_voice>',
			`<asset_references id="a5" images="${stored("a.png")}?x=1&amp;y=2,${stored("b.png")}"></asset_references>`,
		].join("\n");

		expect(serializeOSMLWithScenes(deserializeWithScenes(osml))).toBe(
			osml.replace('"moody"', "&quot;moody&quot;"),
		);
	});

	it("round-trips quotes and angle brackets in attributes and text", () => {
		const original = [
			scene([
				element("speech-id", "speech", "5 < 10 & 20 > 15", {
					name: 'a 24" monitor & a <box>',
				}),
			]),
		];

		const scenes = scenesOf(serializeOSMLWithScenes(original));

		const speech = scenes[0].children[0];
		expect(speech.type).toBe("speech");
		expect(speech.id).toBe("speech-id");
		expect(flatAttributes(speech).name).toBe('a 24" monitor & a <box>');
		expect(getElementText(speech)).toContain("5 < 10 & 20 > 15");
	});

	it("round-trips through serializeOSMLWithScenes, keeping the attributes", () => {
		const original = [
			scene([
				element("image-id", "image", "", {
					referenceImagesOverride: stored("a.png"),
					motion: "pushIn",
				}),
				element("speech-id", "speech", "hello"),
			]),
			scene([
				element("video-id", "video", "", { startFrame: stored("b.png") }),
			]),
		];

		const scenes = scenesOf(serializeOSMLWithScenes(original));

		expect(scenes).toHaveLength(2);

		const firstImage = scenes[0].children[0];
		expect(firstImage.type).toBe("image");
		expect(flatAttributes(firstImage).referenceImagesOverride).toBe(
			stored("a.png"),
		);
		expect(flatAttributes(firstImage).motion).toBe("pushIn");

		const firstSpeech = scenes[0].children[1];
		expect(firstSpeech.type).toBe("speech");
		expect(getPromptText(firstSpeech)).toContain("hello");

		const secondVideo = scenes[1].children[0];
		expect(secondVideo.type).toBe("video");
		expect(flatAttributes(secondVideo).startFrame).toBe(stored("b.png"));
	});
});
