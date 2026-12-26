// @vitest-environment happy-dom

import { afterEach, describe, expect, it, vi } from "vitest";
import { act } from "react";
import { TooltipProvider } from "@/components/ui/tooltip";
import { createNameRef } from "@/lib/canvas/name-refs";
import type { ContentElement, GeneratableElement } from "@/lib/canvas/types";
import { asset, stored } from "@/lib/canvas/__tests__/_assets";
import { findElementById } from "@/lib/canvas/editor-ops";
import {
	parseReferenceImages,
	REFERENCE_IMAGES_ATTR,
	serializeReferenceImages,
} from "@/lib/connectors/attributes/reference-images";
import { GenerationQueueProvider } from "@/lib/generation/generation-queue-provider";
import { ProjectStoreProvider } from "@/lib/project/project-store-provider";
import { createProjectStore } from "@/lib/project/store";
import { resultQueue } from "@/lib/project/__tests__/_canvas";
import {
	click,
	mountOnCanvas,
	noHistory,
} from "@/app/components/canvas/__tests__/_mount";
import { EditorPanelProvider } from "@/app/components/canvas/panel/editor-panel-context";
import { ContinuityReferencesPopover } from "../continuity-references-popover";
import { PanelSection } from "@/app/components/canvas/panel/panel-card";
import {
	ReferenceImagesEditor,
	ReferenceImagesPopover,
} from "../reference-images-popover";

vi.mock("@/app/components/canvas/workspace-context", () => ({
	useShowWorkspace: () => true,
}));
vi.mock("../use-previous-pictures", () => ({
	usePreviousPictureCount: () => 1,
	usePreviousPictures: () => ({
		kind: "ready",
		pictures: [{ name: "Last frame", url: "https://img/last.png" }],
	}),
}));
vi.mock("@/lib/project/use-media-upload", () => ({
	useMediaUpload: () => ({
		openPicker: vi.fn(),
		uploading: [],
		inputElement: null,
	}),
}));

const MIA = "https://img/mia.png";
const mia = asset("asset_avatar", { name: "Mia" });
const ned = asset("asset_avatar", { name: "Ned" });
const vox = asset("asset_voice", { name: "Vox" });

const text = (id: string, value = "") => ({
	id,
	type: "image" as const,
	text: value,
});

/** An element whose prompt tags each of `names`, as typing @Name does. */
function tagging(type: "image" | "video", ...names: string[]): ContentElement {
	return {
		id: "el",
		type,
		generationAttributes: type === "video" ? { continuity: "true" } : {},
		children: [
			text("t", "A scene with "),
			...names.flatMap((name, i) => [createNameRef(name), text(`t${i}`, " ")]),
		],
	} as ContentElement;
}

let canvas: ReturnType<typeof mountOnCanvas>;

afterEach(() => canvas.unmount());

const target = (element: ContentElement) => ({
	element: element as GeneratableElement,
	attrKey: "images",
	label: "References",
});

function mount(element: ContentElement, children: React.ReactNode) {
	canvas = mountOnCanvas([mia, ned, vox, element]);
	canvas.render(
		<ProjectStoreProvider store={createProjectStore()}>
			<TooltipProvider>
				<GenerationQueueProvider
					initialState={resultQueue({ [mia.id]: { imageUrl: MIA } }).outcomes()}
					storage={noHistory}
				>
					<EditorPanelProvider>{children}</EditorPanelProvider>
				</GenerationQueueProvider>
			</TooltipProvider>
		</ProjectStoreProvider>,
	);
}

function open(element: ContentElement, continuity = false) {
	mount(
		element,
		continuity ? (
			<ContinuityReferencesPopover {...target(element)} />
		) : (
			<ReferenceImagesPopover {...target(element)} />
		),
	);
	const trigger = document.body.querySelector<HTMLButtonElement>(
		'[aria-label^="References:"]',
	);
	act(() => {
		trigger?.dispatchEvent(
			new PointerEvent("pointerdown", { bubbles: true, button: 0 }),
		);
		trigger?.click();
	});
	return trigger?.getAttribute("aria-label");
}

const tile = (name: string) =>
	document.body.querySelector(`button[aria-label="View ${name} larger"]`);

describe("ReferenceImagesPopover", () => {
	it("shows the images that tagged assets add, and counts them", () => {
		expect(open(tagging("image", "Mia"))).toBe("References: Project (0) + 1");
		expect(document.body.textContent).toContain("+1 from tagged assets");
		expect(tile("Mia")).not.toBeNull();
		expect(document.body.querySelector(`img[src="${MIA}"]`)).not.toBeNull();
	});

	it("leaves out characters with no avatar picture", () => {
		expect(open(tagging("image", "Mia", "Ned", "Vox"))).toBe(
			"References: Project (0) + 1",
		);
		expect(tile("Mia")).not.toBeNull();
		expect(tile("Ned")).toBeNull();
		expect(tile("Vox")).toBeNull();
	});

	it("previews and counts on its trigger only the tagged assets with a picture", () => {
		open(tagging("image", "Ned", "Mia", "Vox"));

		const trigger = document.body.querySelector('[aria-label^="References:"]');
		expect(trigger?.querySelectorAll('[data-slot="avatar"]')).toHaveLength(1);
		expect(trigger?.textContent).toBe("1");
	});

	it("adds nothing for tagged assets when none has an avatar", () => {
		expect(open(tagging("image", "Ned", "Vox"))).toBe(
			"References: Project (0)",
		);
		expect(document.body.textContent).not.toContain("tagged assets");
	});

	it("adds them to the previous scene's pictures on a video", () => {
		expect(open(tagging("video", "Mia"), true)).toBe(
			"References: Project (0) + 2",
		);
		expect(document.body.textContent).toContain("+1 from tagged assets");
		expect(document.body.textContent).toContain("+1 from the previous scene");
	});

	it("adds nothing from the previous scene while unlinked from it", () => {
		const unlinked = {
			...tagging("video"),
			generationAttributes: { continuity: "false" },
		} as ContentElement;

		expect(open(unlinked, true)).toBe("References: Project (0)");
	});

	it.each([
		["one of its own", "https://img/own.png"],
		["emptied", ""],
	])("says the references are custom once %s", (_, images) => {
		const element = {
			...tagging("image"),
			generationAttributes: { images },
		} as ContentElement;
		mount(
			element,
			<ReferenceImagesEditor {...target(element)} Section={PanelSection} />,
		);

		expect(document.body.textContent).toContain("Custom references");
		expect(document.body.textContent).not.toContain("Using project references");
	});

	it("takes only the removed reference off the element's own", async () => {
		const element = {
			...tagging("image"),
			generationAttributes: {
				[REFERENCE_IMAGES_ATTR]: serializeReferenceImages([
					stored("first.png"),
					stored("second.png"),
				]),
			},
		} as ContentElement;
		mount(
			element,
			<ReferenceImagesEditor
				{...target(element)}
				attrKey={REFERENCE_IMAGES_ATTR}
				Section={PanelSection}
			/>,
		);

		await click('button[aria-label="Remove Reference 1 from references"]');

		const [image] = findElementById(canvas.editor, "el") ?? [];
		expect(
			parseReferenceImages(
				image?.generationAttributes?.[REFERENCE_IMAGES_ATTR],
			),
		).toEqual([stored("second.png")]);
	});

	it("says the references are the project's, even with none yet", () => {
		const element = tagging("image");
		mount(
			element,
			<ReferenceImagesEditor {...target(element)} Section={PanelSection} />,
		);

		expect(document.body.textContent).toContain("Using project references");
	});
});
