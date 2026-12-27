// @vitest-environment happy-dom

import { afterEach, describe, expect, it } from "vitest";
import { act } from "react";
import { Transforms } from "slate";
import { content, scene } from "@/lib/canvas/__tests__/_fixtures";
import { useSceneNumber } from "../hooks/use-scene-number";
import { mountOnCanvas } from "./_mount";

function SceneNumber({ sceneId }: { sceneId: string }) {
	return useSceneNumber(sceneId);
}

let canvas: ReturnType<typeof mountOnCanvas>;
afterEach(() => canvas.unmount());

describe("useSceneNumber", () => {
	it("renumbers a scene when one before it is deleted", async () => {
		canvas = mountOnCanvas(
			["scene-1", "scene-2", "scene-3"].map((id) =>
				scene([content("image", `${id}-image`)], id),
			),
		);
		canvas.render(<SceneNumber sceneId="scene-3" />);
		expect(document.body.textContent).toBe("3");

		await act(async () => Transforms.removeNodes(canvas.editor, { at: [0] }));

		expect(document.body.textContent).toBe("2");
	});
});
