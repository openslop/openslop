// @vitest-environment happy-dom

import { afterEach, describe, expect, it, vi } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { createEditor, type Descendant } from "slate";
import { Slate, withReact } from "slate-react";
import { TooltipProvider } from "@/components/ui/tooltip";
import { asset, element } from "@/lib/canvas/__tests__/_assets";
import { findElementById } from "@/lib/canvas/editor-ops";
import { scene } from "@/lib/canvas/__tests__/_fixtures";
import {
	chooseMenuItem,
	mountOnCanvas,
	openMenu,
} from "@/app/components/canvas/__tests__/_mount";

vi.mock("@/app/components/canvas/hooks/use-image-asset", () => ({
	useImageAsset: () => ({ url: "" }),
}));

const openCreateNamedAsset = vi.hoisted(() => vi.fn());
vi.mock("../asset-edit-context", () => ({
	useAssetEditors: () => ({ openCreateNamedAsset }),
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
	it("says who speaks", () => {
		expect(label(render("Hero", ["Hero"]))).toBe(`Hero. ${LABEL}`);
	});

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

		await openMenu(`button[aria-label="Hero. ${LABEL}"]`);
		await chooseMenuItem("Villain");

		const [spoken] = findElementById(canvas.editor, "el") ?? [];
		expect(spoken?.generationAttributes?.name).toBe("Villain");
	});

	it.each([
		["the name the line is missing", "Ghost", "Ghost"],
		["no name when the line already has a character", "Hero", undefined],
	])("starts a new character with %s", async (_, current, name) => {
		const line = element("el", "speech", "hello", { name: current });
		canvas = mountOnCanvas([
			asset("asset_voice", { name: "Hero" }),
			scene([line]),
		]);
		canvas.render(
			<TooltipProvider>
				<CharacterSwitcher element={line} />
			</TooltipProvider>,
		);

		await openMenu(`button[aria-label$="${LABEL}"]`);
		await chooseMenuItem("New character");

		expect(openCreateNamedAsset).toHaveBeenCalledExactlyOnceWith({
			kind: "character",
			name,
		});
	});
});
