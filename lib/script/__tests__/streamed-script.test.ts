import { describe, expect, it } from "vitest";
import { createEditor } from "slate";
import { withReact } from "slate-react";
import { asset, labels } from "@/lib/canvas/__tests__/_assets";
import { assetText, getAssets } from "@/lib/canvas/assets";
import { getContentElements } from "@/lib/canvas/scenes";
import type { CanvasEditor } from "@/lib/canvas/types";
import { createScriptWriter } from "@/lib/script/script-writer";
import { withAssets } from "@/lib/canvas/editor/with-assets";
import { withSoftBreak } from "@/lib/canvas/editor/with-soft-break";
import { withNodeId } from "@/lib/canvas/editor/with-node-id";
import { withScenes } from "@/lib/canvas/editor/with-scenes";
import { shape } from "@/lib/canvas/__tests__/_fixtures";

const SCRIPT = `<image>A lighthouse at dusk, waves crashing</image>
<speech>The light had burned for a hundred years.</speech>
<sound>waves crashing on rocks</sound>
<video>Ayla climbs the spiral stairs</video>
<speech name="Ayla">Someone has to keep it lit.</speech>
<music>slow melancholic piano</music>
<image>A boy at the door, rain behind him</image>
<speech>And so the keeping passed on.</speech>
`;

const ASSETS = `<asset_style>Moody watercolor</asset_style>
<asset_voice name="Narrator" pitch="low"></asset_voice>
<asset_avatar name="Ayla">A lighthouse keeper in a wool coat</asset_avatar>
<asset_voice name="Ayla" pitch="high"></asset_voice>
`;

const SCENES = [
	["image", "speech", "sound"],
	["video", "speech", "music"],
	["image", "speech"],
];

function written(chunks: string[]): CanvasEditor {
	const editor = withNodeId(
		withScenes(withAssets(withSoftBreak(withReact(createEditor())))),
	);
	editor.defaultModels = () => ({});
	chunks.forEach(createScriptWriter(editor));
	return editor;
}

const scenes = (editor: CanvasEditor) =>
	shape(editor).filter(([first]) => !first?.startsWith("!"));

describe("a script streamed onto the canvas", () => {
	it("opens a scene at each visual as the text trickles in", () => {
		expect(scenes(written(SCRIPT.match(/[^]{1,7}/g) ?? []))).toEqual(SCENES);
	});

	it("forms the same scenes when it arrives in one piece", () => {
		expect(scenes(written([SCRIPT]))).toEqual(SCENES);
	});

	it("clears the script already on the canvas as soon as it starts", () => {
		const editor = written(["<speech>An old draft.</speech>"]);
		const write = createScriptWriter(editor);
		expect(getContentElements(editor.children)).toEqual([]);

		write(SCRIPT);
		expect(scenes(editor)).toEqual(SCENES);
	});

	it("puts the assets it brings ahead of the scenes, in the order written", () => {
		const editor = written((ASSETS + SCRIPT).match(/[^]{1,7}/g) ?? []);

		expect(labels(getAssets(editor.children))).toEqual([
			"asset_style",
			"asset_voice:Narrator",
			"asset_avatar:Ayla",
			"asset_voice:Ayla",
		]);
		expect(editor.children.slice(0, 4)).toEqual(getAssets(editor.children));
		expect(assetText(editor.children, "asset_avatar", "Ayla")).toBe(
			"A lighthouse keeper in a wool coat",
		);
		expect(scenes(editor)).toEqual(SCENES);
	});

	it("keeps the assets of the script it replaces, adding the ones it lacks", () => {
		const editor = written([
			"<asset_style>noir</asset_style><speech>An old draft.</speech>",
		]);

		createScriptWriter(editor)(ASSETS + SCRIPT);

		expect(assetText(editor.children, "asset_style")).toBe("noir");
		expect(getAssets(editor.children)).toHaveLength(4);
		expect(scenes(editor)).toEqual(SCENES);
	});

	it("writes under the assets of a canvas with no script", () => {
		const editor = written([]);
		editor.children = [asset("asset_style")];
		editor.normalize({ force: true });
		expect(scenes(editor)).toEqual([]);

		createScriptWriter(editor)(SCRIPT);

		expect(scenes(editor)).toEqual(SCENES);
	});
});
