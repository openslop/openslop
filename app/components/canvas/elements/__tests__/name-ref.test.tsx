// @vitest-environment happy-dom

import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { Editor, Transforms } from "slate";
import { Editable, type RenderElementProps } from "slate-react";
import { findAsset, kindOfName } from "@/lib/canvas/assets";
import { createNameRef } from "@/lib/canvas/name-refs";
import { isNameRef } from "@/lib/canvas/guards";
import type { ContentElement } from "@/lib/canvas/types";
import { asset } from "@/lib/canvas/__tests__/_assets";
import { TooltipProvider } from "@/components/ui/tooltip";
import { GenerationQueueProvider } from "@/lib/generation/generation-queue-provider";
import {
	click,
	mountOnCanvas,
	noHistory,
} from "@/app/components/canvas/__tests__/_mount";
import { withNameRefs } from "@/lib/canvas/editor/with-name-refs";
import { AssetEditProvider } from "../named-asset/asset-edit-provider";
import { NameRef } from "../name-ref";

vi.mock("../named-asset/new-named-asset-dialog", () => ({
	NewNamedAssetDialog: ({ preset }: { preset: { name?: string } }) => (
		<div data-dialog={`create ${preset.name}`} />
	),
}));
vi.mock("../named-asset/character-edit-dialog", () => ({
	CharacterEditDialog: ({ name }: { name: string }) => (
		<div data-dialog={`character ${name}`} />
	),
}));
vi.mock("../named-asset/image-asset-edit-dialog", () => ({
	ImageAssetEditDialog: ({ name }: { name: string }) => (
		<div data-dialog={`image asset ${name}`} />
	),
}));

const text = (id: string, value = "") => ({ id, text: value });

const image: ContentElement = {
	id: "i",
	type: "image",
	children: [
		text("t0"),
		createNameRef("Mia"),
		text("t1", " meets "),
		createNameRef("Ned"),
		text("t2", " and "),
		createNameRef("Ghost"),
		text("t3", " at "),
		createNameRef("Mill"),
		text("t4"),
	],
};

const renderElement = ({
	attributes,
	children,
	element,
}: RenderElementProps) =>
	isNameRef(element) ? (
		<NameRef attributes={attributes} element={element}>
			{children}
		</NameRef>
	) : (
		<div {...attributes}>{children}</div>
	);

let canvas: ReturnType<typeof mountOnCanvas>;

const mount = (readOnly = false) => {
	canvas = mountOnCanvas([
		asset("asset_avatar", { name: "Mia" }),
		asset("asset_voice", { name: "Mia" }),
		asset("asset_voice", { name: "Ned" }),
		asset("asset_location", { name: "Mill" }),
		image,
	]);
	withNameRefs(canvas.editor);
	const editable = (
		<Editable readOnly={readOnly} renderElement={renderElement} />
	);
	return canvas.render(
		<GenerationQueueProvider initialState={{}} storage={noHistory}>
			<TooltipProvider>
				{readOnly ? (
					editable
				) : (
					<AssetEditProvider>{editable}</AssetEditProvider>
				)}
			</TooltipProvider>
		</GenerationQueueProvider>,
	);
};

const editButton = (name: string) =>
	document.body.querySelector<HTMLButtonElement>(
		`button[aria-label="Edit ${name}"]`,
	);
const createButton = (name: string) =>
	document.body.querySelector<HTMLButtonElement>(
		`button[aria-label="Create ${name}"]`,
	);
const openDialogs = () =>
	Array.from(
		document.body.querySelectorAll<HTMLElement>("[data-dialog]"),
		(dialog) => dialog.dataset.dialog,
	);

afterEach(() => canvas.unmount());

describe("NameRef", () => {
	describe("in an editable canvas", () => {
		beforeEach(() => mount());

		it("opens the character's edit dialog from the chip's edit button", async () => {
			expect(openDialogs()).toEqual([]);

			await click('button[aria-label="Edit Mia"]');

			expect(openDialogs()).toEqual(["character Mia"]);
		});

		it("opens a voice-only character without drawing them", async () => {
			await click('button[aria-label="Edit Ned"]');

			expect(openDialogs()).toEqual(["character Ned"]);
			expect(
				findAsset(canvas.editor.children, "asset_avatar", "Ned"),
			).toBeUndefined();
		});

		it("opens a location's own edit dialog, adding no character of its name", async () => {
			await click('button[aria-label="Edit Mill"]');

			expect(openDialogs()).toEqual(["image asset Mill"]);
			expect(
				findAsset(canvas.editor.children, "asset_voice", "Mill"),
			).toBeUndefined();
		});

		it("opens the new named asset dialog on an unknown name from its chip, adding nothing yet", async () => {
			expect(createButton("Ghost")).not.toBeNull();

			await click('button[aria-label="Create Ghost"]');

			expect(kindOfName(canvas.editor.children, "Ghost")).toBeUndefined();
			expect(openDialogs()).toEqual(["create Ghost"]);
		});

		it("leaves the selection alone when the edit button is clicked", async () => {
			const editor = canvas.editor;
			Transforms.select(editor, Editor.start(editor, [4]));
			const before = editor.selection;

			await click('button[aria-label="Edit Mia"]');

			expect(editor.selection).toEqual(before);
		});

		it("still selects the chip on a click outside the edit button", async () => {
			await click(
				'[data-slate-void] [data-slot="badge"] > span:not([data-slot])',
			);

			const chip = Editor.void(canvas.editor);
			expect(chip?.[0]).toMatchObject({ name: "Mia" });
		});
	});

	it("renders read-only chips without asset editor actions or a provider", async () => {
		await mount(true);

		expect(editButton("Mia")).toBeNull();
		expect(createButton("Ghost")).toBeNull();
		expect(document.body.textContent).toContain("Mia");
		expect(document.body.textContent).toContain("Ghost");
	});
});
