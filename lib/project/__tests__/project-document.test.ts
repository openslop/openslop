import { createEditor, type Editor } from "slate";
import { withHistory } from "slate-history";
import { describe, expect, it } from "vitest";
import { isScene } from "@/lib/canvas/scenes";
import { GenerationQueue } from "@/lib/generation/queue";
import { readyOutcome } from "@/lib/generation/__tests__/_generations";
import {
	resolveDefaultModels,
	type ConnectorModels,
} from "@/lib/connectors/models";
import { flatAttributes } from "@/lib/canvas/element-attributes";
import { createProjectDocument } from "../project-document";
import type { SavedProject } from "../saved-project";
import { createProjectStore, ProjectDataSchema } from "../store";

const RECOMMENDED = { provider: "openslop", model: "Seedream 5 Lite" } as const;
const BYOK = { provider: "runware", model: "Seedream 5 Lite" } as const;

// No provider, so the pair fails to parse and the element takes the default.
const UNPINNED = `<image model="Seedream 5 Lite">a sunset</image>`;
const PINNED = `<image provider="openslop" model="Seedream 5 Lite">a sunset</image>`;

const contentWith = (
	script: string,
	models: ConnectorModels = {},
): SavedProject => ({
	script,
	store: ProjectDataSchema.parse({ models }),
	generation: {},
});

const firstScene = (editor: Editor) => {
	const scene = editor.children.find(isScene);
	if (!scene) throw new Error("no scene");
	return scene;
};

const imageAttrs = (editor: Editor, index: number) =>
	flatAttributes(firstScene(editor).children[index]);

const setup = (accountModels: ConnectorModels = {}) => {
	const editor = withHistory(createEditor());
	const store = createProjectStore();
	editor.defaultModels = () =>
		resolveDefaultModels({
			project: store.getState().models,
			account: accountModels,
		});
	const document = createProjectDocument({
		editor,
		store,
		queue: new GenerationQueue(),
	});
	return { editor, store, document };
};

describe("createProjectDocument.write", () => {
	it("falls back to the account default, keeping an element's own pair", () => {
		const { editor, document } = setup({ image: BYOK });

		document.write(contentWith(`${UNPINNED}${PINNED}`));

		expect(imageAttrs(editor, 0)).toMatchObject(BYOK);
		expect(imageAttrs(editor, 1)).toMatchObject(RECOMMENDED);
	});

	it("resolves against the version's pins, not the live project's", () => {
		const { editor, store, document } = setup();
		store.getState().updateModels({ image: RECOMMENDED });

		document.write(contentWith(UNPINNED, { image: BYOK }));

		expect(imageAttrs(editor, 0)).toMatchObject(BYOK);
		expect(store.getState().models).toEqual({ image: BYOK });
	});

	it("swaps in the results the version holds, dropping the live ones", () => {
		const { document } = setup();
		const live = {
			shot: readyOutcome({ durationSec: 0, imageUrl: "https://cdn/live.png" }),
		};
		const saved = {
			line: readyOutcome({ durationSec: 2, audioUrl: "https://cdn/saved.mp3" }),
		};
		document.write({ ...contentWith(UNPINNED), generation: live });

		document.write({ ...contentWith(UNPINNED), generation: saved });

		expect(document.read().generation).toEqual(saved);
	});
});

const ASSETS = `<asset_style id="style">noir</asset_style>\n<asset_avatar id="avatar" resolution="1440p" format="jpg" name="Ada" provider="openslop" model="Seedream 5 Lite">tall</asset_avatar>\n<asset_voice id="voice" provider="openslop" model="Sonic 3.6" name="Ada"></asset_voice>`;
const SCENE = `--- Scene 1 ---\n<speech id="line">hello</speech>\n<image id="shot">a sunset</image>`;

describe("createProjectDocument.read", () => {
	it("reads back the assets and scenes a version wrote", () => {
		const { document } = setup();

		document.write(contentWith(`${ASSETS}\n${SCENE}`));
		const { script } = document.read();

		expect(script).toContain(`${ASSETS}\n\n--- Scene 1 ---\n<speech`);
		document.write(contentWith(script));
		expect(document.read().script).toBe(script);
	});

	it("pictures the project with an image of its script, not of an asset", () => {
		const { document } = setup();
		document.write({
			...contentWith(`${ASSETS}\n${SCENE}`),
			generation: {
				avatar: readyOutcome({ durationSec: 0, imageUrl: "ada.png" }),
				shot: readyOutcome({ durationSec: 0, imageUrl: "sunset.png" }),
			},
		});

		expect(document.read().thumbnail_url).toBe("sunset.png");
	});

	it.each([
		["the trimmed title", "  Moon  ", "Moon"],
		["Untitled for a blank title", "   ", "Untitled"],
	])("names the project %s", (_, title, name) => {
		const { document } = setup();
		const content = contentWith(SCENE);
		document.write({ ...content, store: { ...content.store, title } });

		expect(document.read().name).toBe(name);
	});
});
