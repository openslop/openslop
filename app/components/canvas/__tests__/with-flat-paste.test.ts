import { describe, expect, it } from "vitest";
import { createEditor } from "slate";
import { withReact } from "slate-react";
import { withScenes } from "../plugins/with-scenes";
import { withFlatPaste } from "../plugins/with-flat-paste";
import { withNodeId } from "../plugins/with-node-id";
import { withAssets } from "../plugins/with-assets";
import { asset } from "@/lib/canvas/__tests__/_assets";
import { CanvasEditor } from "@/lib/canvas/types";
import { content, scene, seedScene, shape } from "./_fixtures";

function makeEditor(): CanvasEditor {
	return withNodeId(withFlatPaste(withScenes(withReact(createEditor()))));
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

	it("lifts the assets of a pasted fragment out of the scenes", () => {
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
