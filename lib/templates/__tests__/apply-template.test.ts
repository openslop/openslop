import type { Editor } from "slate";
import { beforeEach, describe, expect, it } from "vitest";
import {
	assetText,
	namesOfKind,
	findAsset,
	getAssets,
	getCanvasElements,
	imageAssetNamesByKind,
	referenceUrls,
	voiceOf,
} from "@/lib/canvas/assets";
import { setAsset, setReferenceImages } from "@/lib/canvas/asset-ops";
import { buildNode } from "@/lib/generation/generation-graph";
import { DEFAULT_MODELS } from "@/lib/connectors/models";
import { GenerationQueue } from "@/lib/generation/queue";
import { versionOf } from "@/lib/generation/element-generation";
import { needsGeneration } from "@/lib/generation/staleness";
import { applyTemplate } from "../apply-template";
import { getTemplate } from "../templates";
import { createProjectStore, type ProjectStore } from "@/lib/project/store";
import { VoiceSchema } from "@/lib/project/types";
import { makeEditor } from "@/lib/canvas/__tests__/_assets";
import { storeCtx } from "@/lib/generation/__tests__/_context";

let editor: Editor;
let queue: GenerationQueue;
let store: ProjectStore;

const buildContext = () => storeCtx(store, getCanvasElements(editor.children));
const assets = () => getAssets(editor.children);
const settings = () => store.getState().scriptSettings;

const apply = (templateId: string) =>
	applyTemplate(editor, store, queue, buildContext, templateId);

describe("applyTemplate", () => {
	beforeEach(() => {
		editor = makeEditor();
		store = createProjectStore();
		queue = new GenerationQueue();
	});

	it("puts the template's characters on the canvas, each with their look and voice", () => {
		apply("pov-life");
		const {
			appearance,
			avatar: _,
			...voice
		} = getTemplate("pov-life").characters.Protagonist;

		expect(imageAssetNamesByKind(assets()).character).toEqual(["Protagonist"]);
		expect(namesOfKind(assets(), "character")).toEqual([
			"Protagonist",
			"Narrator",
		]);
		expect(assetText(assets(), "asset_avatar", "Protagonist")).toBe(appearance);
		expect(voiceOf(assets(), "Protagonist")).toMatchObject(voice);
	});

	it("gives a character with no appearance the template's voice in place of the user's, and no avatar", () => {
		setAsset(editor, "asset_voice", "Narrator", {
			attrs: { accent: "british", voiceId: "v-mine" },
		});

		apply("pov-life");

		expect(findAsset(assets(), "asset_avatar", "Narrator")).toBeUndefined();
		expect(voiceOf(assets(), "Narrator")).toEqual({
			...VoiceSchema.parse(getTemplate("pov-life").characters.Narrator),
			...DEFAULT_MODELS.speech,
		});
	});

	it("does not leak characters from a previous template", () => {
		apply("pov-life");
		expect(namesOfKind(assets(), "character")).toContain("Protagonist");

		apply("sleep-story");
		expect(namesOfKind(assets(), "character")).toEqual(
			Object.keys(getTemplate("sleep-story").characters),
		);
	});

	it("records which template the project writes against", () => {
		apply("pov-life");
		expect(settings().template).toBe("pov-life");

		apply("sleep-story");
		expect(settings().template).toBe("sleep-story");
	});

	it("wipes the user's title and style, taking the template's style", () => {
		store.getState().setTitle("My Draft");
		setAsset(editor, "asset_style", undefined, { text: "noir" });
		apply("pov-life");

		expect(store.getState().title).toBe("");
		expect(assetText(assets(), "asset_style")).toBe(
			getTemplate("pov-life").style.description,
		);
	});

	it("sets the video length the template is written for", () => {
		apply("pov-life");
		expect(settings().length).toBe(getTemplate("pov-life").length);
	});

	it("drops the format of the script before it, so Sloppy picks one that fits", () => {
		store.getState().updateScriptSettings({ format: "audiobook" });
		apply("pov-life");
		expect(settings().format).toBe("auto");
	});

	it("keeps the language the user picked", () => {
		store.getState().updateScriptSettings({ language: "es" });
		apply("pov-life");
		expect(settings().language).toBe("es");
	});

	it("keeps the prompts drafted in the Media panel", () => {
		setAsset(editor, "asset_media_image", undefined, { text: "A wizard" });
		const draft = findAsset(assets(), "asset_media_image");

		apply("pov-life");

		expect(findAsset(assets(), "asset_media_image")).toEqual(draft);
	});

	it("replaces any earlier reference images with the template's", () => {
		setReferenceImages(editor, ["user://a.png", "user://b.png"]);
		apply("pov-life");
		expect(referenceUrls(assets()).length).toBeGreaterThan(0);

		apply("sleep-story");
		expect(referenceUrls(assets())).toEqual(
			getTemplate("sleep-story").referenceImages,
		);
	});

	it("keeps the user's video settings", () => {
		store.getState().updateVideoSettings({
			aspectRatio: "9:16",
			captions: false,
			filmGrain: true,
		});
		const videoSettings = store.getState().videoSettings;

		apply("pov-life");

		expect(store.getState().videoSettings).toEqual(videoSettings);
	});

	it("keeps the project's media", () => {
		store
			.getState()
			.addMedia([
				{ kind: "video", name: "clip.mp4", url: "https://blob/clip" },
			]);
		const { media } = store.getState();

		apply("pov-life");

		expect(store.getState().media).toEqual(media);
	});

	it("keeps the models the project pins", () => {
		store.getState().updateModels({
			text: { provider: "anthropic", model: "claude-sonnet" },
		});
		const { models } = store.getState();

		apply("pov-life");

		expect(store.getState().models).toEqual(models);
	});

	it("leaves the script's scenes where they are", () => {
		editor.children = [
			{
				id: "scene",
				type: "scene",
				children: [
					{
						id: "line",
						type: "speech",
						children: [{ id: "line-t", text: "hello" }],
					},
				],
			},
		];

		apply("pov-life");

		expect(editor.children.at(-1)).toMatchObject({ id: "scene" });
		expect(assets().length).toBe(editor.children.length - 1);
	});

	it("pins each prebuilt avatar on its avatar asset, fresh on arrival", () => {
		apply("pov-life");
		const avatar = findAsset(assets(), "asset_avatar", "Protagonist");
		if (!avatar) throw new Error("The template has no Protagonist");
		const node = buildNode(avatar, buildContext());
		const version = versionOf(queue.getGeneration(node.id));

		expect(version?.result.imageUrl).toBe(
			getTemplate("pov-life").characters.Protagonist.avatar,
		);
		expect(version?.pinned).toBe(true);
		expect(version?.result.uploaded).toBeUndefined();
		expect(needsGeneration(node, queue)).toBe(false);
	});
});
