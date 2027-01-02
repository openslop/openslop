// @vitest-environment happy-dom

import type { ReactNode } from "react";
import { afterEach, expect, it, vi } from "vitest";
import { TooltipProvider } from "@/components/ui/tooltip";
import { content, scene, shape } from "@/lib/canvas/__tests__/_fixtures";
import Canvas from "../canvas";
import { AssetEditProvider } from "../elements/named-asset/asset-edit-provider";
import { chooseMenuItem, mountOnCanvas, openMenu } from "./_mount";

vi.mock("../elements/element-container", () => ({
	ElementContainer: ({ children }: { children: ReactNode }) => children,
}));
vi.mock("../elements/scene-container", () => ({
	SceneContainer: ({ children }: { children: ReactNode }) => children,
}));

let canvas: ReturnType<typeof mountOnCanvas>;
afterEach(() => canvas.unmount());

it("adds an element right after the card whose + was pressed", async () => {
	canvas = mountOnCanvas([
		scene([content("image", "fox"), content("speech", "line")]),
	]);
	await canvas.render(
		<TooltipProvider>
			<AssetEditProvider>
				<Canvas />
			</AssetEditProvider>
		</TooltipProvider>,
	);

	await openMenu('button[aria-label="Insert element"]');
	await chooseMenuItem("Sound");

	expect(shape(canvas.editor)).toEqual([["image", "sound", "speech"]]);
});
