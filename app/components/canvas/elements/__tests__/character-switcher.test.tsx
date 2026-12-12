// @vitest-environment happy-dom

import { act } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { createEditor, type Descendant } from "slate";
import { Slate, withReact } from "slate-react";
import { TooltipProvider } from "@/components/ui/tooltip";
import { asset, element } from "@/lib/canvas/__tests__/_assets";
import { findElementById } from "@/lib/canvas/editor-ops";
import { scene } from "@/app/components/canvas/__tests__/_fixtures";
import { mountOnCanvas } from "@/app/components/canvas/__tests__/_mount";

vi.mock("@/app/components/canvas/hooks/use-image-asset", () => ({
	useImageAsset: () => ({ url: "" }),
}));

vi.mock("../asset-edit-context", () => ({
	useAssetEditors: () => ({ openCreateNamedAsset: () => {} }),
}));

import { CharacterSwitcher } from "../character-switcher";

const LABEL = "Select which character speaks";
const label = (html: string) => /aria-label="([^"]*)"/.exec(html)?.[1];

function render(name: string | undefined, characters: string[]) {
	const line = element("el", "speech", "", name ? { name } : {});
	const nodes = [
		...characters.map((character) => asset("asset_voice", { name: character })),
		line,
	] as Descendant[];
	return renderToStaticMarkup(
		<TooltipProvider>
			<Slate editor={withReact(createEditor())} initialValue={nodes}>
				<CharacterSwitcher element={line} />
			</Slate>
		</TooltipProvider>,
	);
}

describe("CharacterSwitcher", () => {
	it("says a line has no character picked", () => {
		expect(label(render(undefined, ["Hero"]))).toBe(
			`No character picked for this line. ${LABEL}`,
		);
	});

	it("says a line's character doesn't exist", () => {
		expect(label(render("Ghost", ["Hero"]))).toBe(
			`No character named Ghost. ${LABEL}`,
		);
	});

	it("shows the switcher before the project has characters", () => {
		expect(label(render(undefined, []))).toBe(
			`No character picked for this line. ${LABEL}`,
		);
	});

	it("shows no problem for a known character", () => {
		expect(label(render("Hero", ["Hero"]))).toBe(LABEL);
	});
});

describe("picking who speaks", () => {
	let canvas: ReturnType<typeof mountOnCanvas>;
	afterEach(() => canvas.unmount());

	it("gives the line the character picked", async () => {
		const line = element("el", "speech", "hello", { name: "Hero" });
		canvas = mountOnCanvas([
			asset("asset_voice", { name: "Hero" }),
			asset("asset_voice", { name: "Villain" }),
			scene([line]),
		]);
		canvas.render(
			<TooltipProvider>
				<CharacterSwitcher element={line} />
			</TooltipProvider>,
		);

		await act(async () =>
			document.body
				.querySelector(`button[aria-label="${LABEL}"]`)
				?.dispatchEvent(
					new PointerEvent("pointerdown", { bubbles: true, button: 0 }),
				),
		);
		await act(async () =>
			Array.from(document.body.querySelectorAll('[role="menuitemradio"]'))
				.find((item) => item.textContent === "Villain")
				?.dispatchEvent(new MouseEvent("click", { bubbles: true })),
		);

		const [spoken] = findElementById(canvas.editor, "el") ?? [];
		expect(spoken?.generationAttributes?.name).toBe("Villain");
	});
});
