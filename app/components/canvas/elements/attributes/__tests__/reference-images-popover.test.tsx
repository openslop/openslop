// @vitest-environment happy-dom

import { afterEach, describe, expect, it, vi } from "vitest";
import { act } from "react";
import { TooltipProvider } from "@/components/ui/tooltip";
import { createNameRef } from "@/lib/canvas/name-refs";
import type { ContentElement, GeneratableElement } from "@/lib/canvas/types";
import { asset, references, stored } from "@/lib/canvas/__tests__/_assets";
import { referenceUrls } from "@/lib/canvas/assets";
import { requireElement } from "@/lib/canvas/editor-ops";
import {
	parseReferenceImages,
	REFERENCE_IMAGES_ATTR,
	serializeReferenceImages,
} from "@/lib/connectors/attributes/reference-images";
import { GenerationQueueProvider } from "@/lib/generation/generation-queue-provider";
import { MediaPanelProvider } from "@/app/components/canvas/media/media-panel-context";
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

const text = (id: string, value = "") => ({ id, text: value });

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
let store: ReturnType<typeof createProjectStore>;

afterEach(() => canvas.unmount());

const target = (element: ContentElement) => ({
	element: element as GeneratableElement,
	attrKey: "images",
	label: "References",
});

function mount(
	element: ContentElement,
	children: React.ReactNode,
	projectUrls: string[] = [],
) {
	canvas = mountOnCanvas([mia, ned, vox, references(...projectUrls), element]);
	store = createProjectStore();
	canvas.render(
		<ProjectStoreProvider store={store}>
			<TooltipProvider>
				<GenerationQueueProvider
					initialState={resultQueue({ [mia.id]: { imageUrl: MIA } }).outcomes()}
					storage={noHistory}
				>
					<EditorPanelProvider>
						<MediaPanelProvider>{children}</MediaPanelProvider>
					</EditorPanelProvider>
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

function mountWithOwn(...urls: string[]) {
	const element = {
		...tagging("image"),
		generationAttributes: {
			[REFERENCE_IMAGES_ATTR]: serializeReferenceImages(urls),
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
}

const own = () => {
	const [image] = requireElement(canvas.editor, "el");
	return parseReferenceImages(
		image.generationAttributes?.[REFERENCE_IMAGES_ATTR],
	);
};

const tile = (name: string) =>
	document.body.querySelector(`button[aria-label="View ${name} larger"]`);

describe("ReferenceImagesPopover", () => {
	it("shows the images that tagged assets add, and counts them", () => {
		expect(open(tagging("image", "Mia"))).toBe("References: Project (0) + 1");
		expect(document.body.textContent).toContain("+1 from tagged assets");
		expect(tile("Mia")).not.toBeNull();
		expect(document.body.querySelector(`img[src="${MIA}"]`)).not.toBeNull();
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
		mountWithOwn(stored("first.png"), stored("second.png"));

		await click('button[aria-label="Remove Reference 1 from references"]');

		expect(own()).toEqual([stored("second.png")]);
	});

	it("takes a project reference off this element alone", async () => {
		const element = tagging("image");
		mount(
			element,
			<ReferenceImagesEditor
				{...target(element)}
				attrKey={REFERENCE_IMAGES_ATTR}
				Section={PanelSection}
			/>,
			[stored("first.png"), stored("second.png")],
		);

		await click('button[aria-label="Remove Reference 1 from references"]');

		expect(own()).toEqual([stored("second.png")]);
		expect(referenceUrls(canvas.editor.children)).toEqual([
			stored("first.png"),
			stored("second.png"),
		]);
	});

	it("adds the picture picked from the media library to the element's own", async () => {
		mountWithOwn(stored("first.png"));
		act(() =>
			store
				.getState()
				.addMedia([
					{ kind: "image", name: "second", url: stored("second.png") },
				]),
		);

		await click('button[aria-label="Add reference image"]');
		await click('button[aria-label="Use this"]');

		expect(own()).toEqual([stored("first.png"), stored("second.png")]);
	});

	it("goes back to the project's references on Reset", async () => {
		mountWithOwn(stored("first.png"));

		await click('button[aria-label="Reset references"]');

		expect(own()).toBeUndefined();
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
