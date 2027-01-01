import { describe, expect, it } from "vitest";
import type { Editor } from "slate";
import { HistoryEditor, withHistory } from "slate-history";
import { DEFAULT_TTS_MODEL } from "@/lib/connectors/tts/models";
import { inputsFor } from "@/lib/generation/__tests__/_graph";
import { getPromptText } from "@/lib/generation/inputs";
import {
	addNamedAsset,
	addElementReferences,
	clearDraft,
	isBlankDraft,
	restoreDraft,
	ensureAsset,
	removeAsset,
	removeNamedAsset,
	removeProjectAssets,
	setAsset,
	setReferenceImages,
} from "../asset-ops";
import {
	assetText,
	namesOfKind,
	findAsset,
	getAssets,
	imageAssetNamesByKind,
	referenceUrls,
	requireAsset,
} from "../assets";
import { createCanvasElement } from "../create-canvas-element";
import { flatAttributes } from "../element-attributes";
import { getContentElements } from "../scenes";
import type { AssetType, ContentElement, Scene } from "../types";
import { asset, labels, makeEditor, references, stored } from "./_assets";

const PINNED = { provider: "runware", model: "Seedream 5 Lite" } as const;
const CARTESIA = { provider: "cartesia", model: "Sonic 3.6" } as const;

const speech = (id: string) => createCanvasElement("speech", { id });

const scene = (id: string, ...children: ContentElement[]): Scene => ({
	id,
	type: "scene",
	children,
});

const shownBy = (editor: ReturnType<typeof makeEditor>) =>
	getContentElements(editor.children).map(getPromptText);

describe("setAsset", () => {
	it("adds a new asset at the top, ahead of the script", () => {
		const editor = makeEditor([
			asset("asset_avatar", { name: "Kai" }),
			scene("s1", speech("n1")),
		]);

		setAsset(editor, "asset_style", undefined);

		expect(labels(editor.children)).toEqual([
			"asset_style",
			"asset_avatar:Kai",
			"s1",
		]);
	});

	it("trims the text a new asset is given", () => {
		const editor = makeEditor();

		setAsset(editor, "asset_style", undefined, { text: "  ink wash  " });

		const style = findAsset(editor.children, "asset_style");
		expect(style && getPromptText(style)).toBe("ink wash");
		expect(style?.children).toMatchObject([
			{ text: "\u200B" },
			{ text: "ink wash" },
		]);
	});

	it("adds an asset, then updates it in place", () => {
		const editor = makeEditor();

		setAsset(editor, "asset_avatar", "Mia", {
			attrs: PINNED,
			text: "Brown hair",
		});
		setAsset(editor, "asset_avatar", "Mia", {
			attrs: { model: "Seedream 5 Lite" },
			text: "Red hair",
		});

		expect(getAssets(editor.children)).toHaveLength(1);
		const avatar = findAsset(editor.children, "asset_avatar", "Mia");
		expect(avatar).toMatchObject({
			generationAttributes: { name: "Mia", model: "Seedream 5 Lite" },
		});
		expect(avatar && getPromptText(avatar)).toBe("Red hair");
	});

	it("leaves the text alone when only attributes change, and the reverse", () => {
		const editor = makeEditor([
			asset("asset_avatar", { name: "Mia", text: "warm" }),
		]);

		setAsset(editor, "asset_avatar", "Mia", { attrs: PINNED });
		const afterAttrs = findAsset(editor.children, "asset_avatar", "Mia");
		setAsset(editor, "asset_avatar", "Mia", { text: "cold" });
		const afterText = findAsset(editor.children, "asset_avatar", "Mia");

		expect(afterAttrs && getPromptText(afterAttrs)).toBe("warm");
		expect(afterText?.generationAttributes).toMatchObject({
			name: "Mia",
			...PINNED,
		});
		expect(afterText && getPromptText(afterText)).toBe("cold");
	});

	it("clears an asset's text", () => {
		const editor = makeEditor([asset("asset_style", { text: "ink wash" })]);

		setAsset(editor, "asset_style", undefined, { text: "" });

		expect(assetText(editor.children, "asset_style")).toBe("");
	});

	it("deletes an attribute set to null or undefined", () => {
		const editor = makeEditor([
			asset("asset_voice", {
				name: "Mia",
				attrs: { gender: "feminine", accent: "british", voiceId: "v1" },
			}),
		]);

		setAsset(editor, "asset_voice", "Mia", {
			attrs: { accent: null, voiceId: undefined, pitch: "low" },
		});

		expect(
			findAsset(editor.children, "asset_voice", "Mia")?.generationAttributes,
		).toEqual({
			name: "Mia",
			...DEFAULT_TTS_MODEL,
			gender: "feminine",
			pitch: "low",
		});
	});

	it("stamps a new asset with its default model, and keeps an existing one's", () => {
		const editor = makeEditor(
			[
				asset("asset_avatar", {
					name: "Bob",
					attrs: { provider: "openslop", model: "Seedream 5 Lite" },
				}),
			],
			{ image: PINNED, speech: CARTESIA },
		);

		setAsset(editor, "asset_avatar", "Mia", { text: "Brown hair" });
		setAsset(editor, "asset_voice", "Mia");
		setAsset(editor, "asset_avatar", "Bob", { text: "Red hair" });
		setAsset(editor, "asset_style", undefined, { text: "ink wash" });

		const attrs = (type: AssetType, name?: string) =>
			findAsset(editor.children, type, name)?.generationAttributes;
		expect(attrs("asset_avatar", "Mia")).toMatchObject({
			name: "Mia",
			...PINNED,
		});
		expect(attrs("asset_voice", "Mia")).toEqual({ name: "Mia", ...CARTESIA });
		expect(attrs("asset_avatar", "Bob")).toMatchObject({
			provider: "openslop",
			model: "Seedream 5 Lite",
		});
		expect(attrs("asset_style")).toEqual({});
	});
});

describe("setReferenceImages", () => {
	it("holds the deduped list on one references element, kept when emptied", () => {
		const editor = makeEditor([
			references("https://img/x.png"),
			scene("s1", speech("n1")),
		]);

		setReferenceImages(editor, [
			stored("a.png"),
			stored("b.png"),
			stored("a.png"),
		]);

		expect(labels(editor.children)).toEqual(["asset_references", "s1"]);
		expect(referenceUrls(editor.children)).toEqual([
			stored("a.png"),
			stored("b.png"),
		]);

		setReferenceImages(editor, []);

		expect(labels(editor.children)).toEqual(["asset_references", "s1"]);
		expect(referenceUrls(editor.children)).toEqual([]);
	});
});

describe("removeProjectAssets", () => {
	it("removes the project's assets and keeps the media drafts and scenes", () => {
		const draft = asset("asset_media_image", { text: "A wizard" });
		const first = scene("s1", speech("n1"));
		const editor = makeEditor([
			asset("asset_style", { text: "ink wash" }),
			asset("asset_avatar", { name: "Mia" }),
			asset("asset_voice", { name: "Mia" }),
			asset("asset_voice", { name: "Narrator" }),
			draft,
			first,
		]);

		removeProjectAssets(editor);

		expect(editor.children).toEqual([draft, first]);
	});
});

describe("removeAsset and removeNamedAsset", () => {
	const showing = (
		type: "image" | "video",
		id: string,
		text: string,
	): ContentElement => createCanvasElement(type, { id, text });
	const makeCharacters = () =>
		makeEditor([
			asset("asset_style", { text: "ink wash" }),
			asset("asset_avatar", { name: "Mia" }),
			asset("asset_voice", { name: "Mia" }),
			asset("asset_avatar", { name: "Bob" }),
			asset("asset_voice", { name: "Narrator" }),
			scene(
				"s1",
				showing("image", "i1", "{{Mia}} and {{Bob}}"),
				showing("video", "v1", "{{Mia}}"),
			),
			scene("s2", showing("image", "i2", "{{Bob}}")),
		]);

	it("removes a character's avatar and voice, leaving every prompt that names it", () => {
		const editor = makeCharacters();
		const shown = shownBy(editor);

		removeNamedAsset(editor, "Mia");

		expect(labels(getAssets(editor.children))).toEqual([
			"asset_style",
			"asset_avatar:Bob",
			"asset_voice:Narrator",
		]);
		expect(namesOfKind(editor.children, "character")).toEqual([
			"Bob",
			"Narrator",
		]);
		expect(shownBy(editor)).toEqual(shown);
	});

	it("restores what it removed, the character's look and voice back as they were", () => {
		const editor = makeCharacters();
		const before = getAssets(editor.children).map(flatAttributes);

		removeNamedAsset(editor, "Mia")();

		expect(getAssets(editor.children).map(flatAttributes)).toEqual(
			expect.arrayContaining(before),
		);
		expect(namesOfKind(editor.children, "character")).toEqual([
			"Mia",
			"Bob",
			"Narrator",
		]);
	});

	it("removes only the avatar, so the character keeps its voice and drops out of pictures", () => {
		const editor = makeCharacters();

		removeAsset(editor, "asset_avatar", "Mia");

		expect(findAsset(editor.children, "asset_voice", "Mia")).toBeDefined();
		expect(imageAssetNamesByKind(editor.children).character).toEqual(["Bob"]);
		expect(namesOfKind(editor.children, "character")).toContain("Mia");
	});

	it("removes an asset listed under nothing alone", () => {
		const editor = makeCharacters();

		removeAsset(editor, "asset_style");

		expect(labels(getAssets(editor.children))).toEqual([
			"asset_avatar:Mia",
			"asset_voice:Mia",
			"asset_avatar:Bob",
			"asset_voice:Narrator",
		]);
		expect(shownBy(editor)).toEqual([
			"{{Mia}} and {{Bob}}",
			"{{Mia}}",
			"{{Bob}}",
		]);
	});

	it("puts back the one asset it removed", () => {
		const editor = makeCharacters();
		const before = getAssets(editor.children).map(flatAttributes);

		removeAsset(editor, "asset_style")();

		expect(getAssets(editor.children).map(flatAttributes)).toEqual(before);
	});
});

describe("addNamedAsset", () => {
	it("gives a new character a look and a voice", () => {
		const editor = makeEditor([scene("s1", speech("n1"))]);

		addNamedAsset(editor, "character", "Mia");

		expect(labels(editor.children)).toEqual(
			expect.arrayContaining(["asset_avatar:Mia", "asset_voice:Mia"]),
		);
	});

	it("gives a new location only its image asset", () => {
		const editor = makeEditor([scene("s1", speech("n1"))]);

		addNamedAsset(editor, "location", "Mill");

		expect(labels(editor.children)).toEqual(["asset_location:Mill", "s1"]);
	});
});

describe("ensureAsset", () => {
	it("adds an empty art style", () => {
		const editor = makeEditor([scene("s1", speech("n1"))]);

		ensureAsset(editor, "asset_style");

		expect(labels(editor.children)).toEqual(["asset_style", "s1"]);
	});

	it("leaves an existing asset alone", () => {
		const mia = asset("asset_voice", {
			name: "Mia",
			attrs: { gender: "feminine" },
		});
		const editor = makeEditor([mia]);

		ensureAsset(editor, "asset_voice", "Mia");

		expect(editor.children).toEqual([mia]);
	});
});

describe("addElementReferences", () => {
	const imageWith = (attrs: Record<string, string> = {}) =>
		createCanvasElement("image", { id: "i1", attrs });
	const ownReferences = (editor: ReturnType<typeof makeEditor>) =>
		getContentElements(editor.children)[0]?.generationAttributes
			?.referenceImagesOverride;

	it("starts from the project's references while the element uses them", () => {
		const editor = makeEditor([
			references(stored("a.png")),
			scene("s1", imageWith()),
		]);

		addElementReferences(editor, "i1", "referenceImagesOverride", [
			stored("b.png"),
		]);

		expect(ownReferences(editor)).toBe(`${stored("a.png")},${stored("b.png")}`);
	});

	it("adds to the element's own and never repeats one", () => {
		const editor = makeEditor([
			references(stored("a.png")),
			scene("s1", imageWith({ referenceImagesOverride: stored("b.png") })),
		]);

		addElementReferences(editor, "i1", "referenceImagesOverride", [
			stored("b.png"),
			stored("c.png"),
		]);

		expect(ownReferences(editor)).toBe(`${stored("b.png")},${stored("c.png")}`);
	});
});

describe("restoreDraft", () => {
	const inputs = {
		prompt: "A wizard {{Mia}}",
		attributes: { resolution: "720p" },
		reads: {},
		dependencies: {},
	};

	it("puts the draft on the version's inputs", () => {
		const editor = makeEditor([
			asset("asset_media_image"),
			scene("s1", speech("n1")),
		]);

		restoreDraft(editor, "asset_media_image", { inputs });

		const draft = findAsset(editor.children, "asset_media_image");
		expect(draft && getPromptText(draft)).toBe("A wizard {{Mia}}");
		expect(draft?.generationAttributes).toEqual({ resolution: "720p" });
	});
});

describe("the canvas's undo", () => {
	const wizard = asset("asset_media_image", { text: "A wizard" });
	const dragon = { inputs: inputsFor("A dragon") };

	it.each<[string, (editor: Editor) => void, string]>([
		[
			"restored",
			(editor) => restoreDraft(editor, "asset_media_image", dragon),
			"A dragon",
		],
		["cleared", (editor) => clearDraft(editor, wizard), ""],
	])("leaves a %s draft as it is", (_, change, prompt) => {
		const editor = withHistory(makeEditor([wizard]));

		change(editor);
		HistoryEditor.undo(editor);

		expect(
			getPromptText(requireAsset(editor.children, "asset_media_image")),
		).toBe(prompt);
	});
});

describe("clearDraft", () => {
	const newDraft = () => {
		const editor = makeEditor([], { image: PINNED });
		ensureAsset(editor, "asset_media_image");
		const draft = () => requireAsset(editor.children, "asset_media_image");
		return { editor, draft };
	};

	const edit = (editor: Editor) =>
		restoreDraft(editor, "asset_media_image", {
			inputs: inputsFor("A wizard", {
				provider: "openslop",
				model: "Muse Image",
			}),
		});

	it.each([
		["its prompt", { text: "A wizard" }],
		["its model", { attrs: { model: "Muse Image" } }],
	])("counts a draft as blank until %s changes", (_, change) => {
		const { editor, draft } = newDraft();
		expect(isBlankDraft(editor, draft())).toBe(true);

		setAsset(editor, "asset_media_image", undefined, change);

		expect(isBlankDraft(editor, draft())).toBe(false);
	});

	it("puts the draft back on a blank prompt and the project's model", () => {
		const { editor, draft } = newDraft();
		const fresh = draft().generationAttributes;
		edit(editor);

		clearDraft(editor, draft());

		expect(getPromptText(draft())).toBe("");
		expect(draft().generationAttributes).toEqual(fresh);
		expect(fresh).toMatchObject(PINNED);
	});
});
