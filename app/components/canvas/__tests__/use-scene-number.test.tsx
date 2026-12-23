// @vitest-environment happy-dom

import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { createEditor, Transforms } from "slate";
import { Slate, withReact } from "slate-react";
import { content, scene } from "@/lib/canvas/__tests__/_fixtures";
import { useSceneNumber } from "../hooks/use-scene-number";

function SceneNumber({ sceneId }: { sceneId: string }) {
	return useSceneNumber(sceneId);
}

const container = document.body.appendChild(document.createElement("div"));
let root: Root;
const editor = withReact(createEditor());

beforeEach(async () => {
	root = createRoot(container);
	await act(async () =>
		root.render(
			<Slate
				editor={editor}
				initialValue={["scene-1", "scene-2", "scene-3"].map((id) =>
					scene([content("image", `${id}-image`)], id),
				)}
			>
				<SceneNumber sceneId="scene-3" />
			</Slate>,
		),
	);
});

afterEach(() => act(() => root.unmount()));

describe("useSceneNumber", () => {
	it("renumbers a scene when one before it is deleted", async () => {
		await act(async () => Transforms.removeNodes(editor, { at: [0] }));

		expect(container.textContent).toBe("2");
	});
});
