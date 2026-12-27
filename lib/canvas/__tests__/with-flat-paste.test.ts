import { describe, expect, it, vi } from "vitest";
import { createEditor } from "slate";
import { withReact } from "slate-react";
import { withScenes } from "../editor/with-scenes";
import { withFlatPaste } from "../editor/with-flat-paste";
import { withNodeId } from "../editor/with-node-id";
import { withAssets } from "../editor/with-assets";
import { asset } from "@/lib/canvas/__tests__/_assets";
import { CanvasEditor } from "@/lib/canvas/types";
import { findAsset } from "@/lib/canvas/assets";
import { getContentElements } from "@/lib/canvas/scenes";
import { flatAttributes } from "@/lib/canvas/element-attributes";
import {
	getElementBodyText,
	serializeOSMLWithScenes,
} from "@/lib/canvas/osml-serializer";
import {
	content,
	fakeDataTransfer,
	scene,
	seedScene,
	shape,
} from "./_fixtures";

function makeEditor(): CanvasEditor {
	const editor = withNodeId(
		withFlatPaste(withScenes(withReact(createEditor()))),
	);
	editor.defaultModels = () => ({});
	return editor;
}

/** What a page puts on the clipboard for Slate to read back as a fragment. */
function pasteFragment(editor: CanvasEditor, fragment: unknown[]) {
	vi.stubGlobal("window", { atob });
	const encoded = btoa(encodeURIComponent(JSON.stringify(fragment)));
	const html = `<span data-slate-fragment="${encoded}"></span>`;
	editor.insertFragmentData(fakeDataTransfer({ "text/html": html }));
}

describe("withFlatPaste", () => {
	it("pastes every element of a copied scene into the canvas's scenes", () => {
		const editor = makeEditor();
		seedScene(editor, scene([content("speech", "n0")]));

		editor.insertFragment([
			scene(
				[
					content("image", "i1"),
					content("speech", "n1"),
					content("sound", "s1"),
				],
				"ps1",
			),
		]);

		expect(shape(editor)).toEqual([["image", "speech", "sound"]]);
	});

	it("handles a mixed fragment of scenes and bare content", () => {
		const editor = makeEditor();
		seedScene(editor, scene([content("speech", "n0")]));

		editor.insertFragment([
			scene([content("image", "i1")], "ps1"),
			content("music", "m1"),
			scene([content("video", "v1")], "ps2"),
		]);

		expect(shape(editor)).toEqual([["image", "music"], ["video"]]);
	});

	it("lifts the tiles of a pasted fragment out of the scenes", () => {
		const editor = withAssets(makeEditor());
		seedScene(editor, scene([content("speech", "n0")]));

		editor.insertFragment([
			scene([content("image", "i1")], "ps1"),
			asset("asset_avatar", { name: "Mia" }),
			scene([content("sound", "snd1")], "ps2"),
		]);

		const types = shape(editor).flat();
		expect(types).toContain("sound");
		expect(types).not.toContain("asset_avatar");
	});
});

describe("withFlatPaste plain text from the clipboard", () => {
	it("keeps newlines inside the current element", () => {
		const editor = makeEditor();
		seedScene(editor, scene([content("speech", "n0", "hello")]));

		editor.insertTextData(fakeDataTransfer({ "text/plain": "a\r\nb\rc" }));

		const elements = getContentElements(editor.children);
		expect(elements).toHaveLength(1);
		expect(getElementBodyText(elements[0])).toBe("helloa\nb\nc");
	});
});

describe("withFlatPaste fragment from the clipboard", () => {
	it("keeps an element's attributes and text, under an id of its own", () => {
		const editor = makeEditor();
		seedScene(editor, scene([content("image", "i0")]));

		pasteFragment(editor, [
			scene([
				{
					...content("speech", "c1", "Hi there"),
					generationAttributes: { name: "Lyra" },
				},
			]),
		]);

		const [speech] = getContentElements(editor.children);
		expect(speech.id).not.toBe("c1");
		expect(speech.generationAttributes?.name).toBe("Lyra");
		expect(getElementBodyText(speech)).toBe("Hi there");
	});

	it("drops a URL the element's schema does not offer", () => {
		const editor = withAssets(makeEditor());
		seedScene(editor, scene([content("image", "i0")]));
		const outside = "https://attacker.example/x.png";

		pasteFragment(editor, [
			{
				type: "asset_references",
				generationAttributes: { images: outside },
				children: [{ text: "" }],
			},
			{
				type: "video",
				generationAttributes: { startFrame: outside },
				layoutAttributes: { uploadedFrame: outside },
				children: [{ text: "a river" }],
			},
		]);

		const [video] = getContentElements(editor.children);
		expect(flatAttributes(video)).toMatchObject({ startFrame: "none" });
		expect(flatAttributes(video)).not.toHaveProperty("uploadedFrame");
		expect(
			findAsset(editor.children, "asset_references")?.generationAttributes,
		).toEqual({});
	});

	it("drops an attribute that is not text, so the canvas still saves", () => {
		const editor = makeEditor();
		seedScene(editor, scene([content("image", "i0")]));

		pasteFragment(editor, [
			{
				type: "speech",
				generationAttributes: { name: { first: "Lyra" } },
				children: [{ text: "Hi there" }],
			},
		]);

		const [speech] = getContentElements(editor.children);
		expect(speech.generationAttributes).not.toHaveProperty("name");
		expect(() => serializeOSMLWithScenes(editor.children)).not.toThrow();
	});
});
