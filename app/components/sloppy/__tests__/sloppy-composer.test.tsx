// @vitest-environment happy-dom

import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, type ReactNode } from "react";
import { createRoot, type Root } from "react-dom/client";
import { TooltipProvider } from "@/components/ui/tooltip";
import { click, type } from "@/app/components/canvas/__tests__/_mount";
import { SloppyComposer } from "../sloppy-composer";

const send = vi.fn();
const stop = vi.fn();
let loading = false;
let uploading: string[] = [];
let isDraggingOver = false;
let attach: (urls: string[]) => void;

const CAT = { name: "cat", kind: "image", url: "https://blob/cat.png" };
const DOG = { name: "dog", kind: "image", url: "https://blob/dog.png" };

vi.mock("../sloppy-provider", () => ({
	useSloppy: () => ({ send, stop, loading }),
}));
vi.mock("@/app/components/models/text-model-select", () => ({
	TextModelSelect: () => null,
}));
vi.mock("@/app/components/canvas/elements/media-picker", () => ({
	useMediaPicker: ({ onPickMany }: { onPickMany: typeof attach }) => {
		attach = onPickMany;
		return { upload: { uploading, isDraggingOver } };
	},
	MediaPickerPopover: ({ children }: { children: ReactNode }) => children,
}));
vi.mock("@/app/components/canvas/elements/asset-tiles", () => ({
	LibraryMediaTile: () => null,
}));
vi.mock("@/lib/project/use-project", () => ({
	useProject: (select: (state: object) => unknown) =>
		select({ media: [CAT, DOG] }),
}));

const container = document.body.appendChild(document.createElement("div"));
let root: Root;

const textarea = () =>
	container.querySelector<HTMLTextAreaElement>(
		'textarea[aria-label="Message Sloppy"]',
	);

async function typeAndPressEnter(text: string, init: KeyboardEventInit = {}) {
	const input = textarea();
	if (!input) throw new Error("No composer");
	await type(input, text);
	act(() => {
		input.dispatchEvent(
			new KeyboardEvent("keydown", {
				key: "Enter",
				bubbles: true,
				...init,
			}),
		);
	});
}

function render() {
	act(() =>
		root.render(
			<TooltipProvider>
				<SloppyComposer />
			</TooltipProvider>,
		),
	);
}

beforeEach(() => {
	loading = false;
	uploading = [];
	isDraggingOver = false;
	root = createRoot(container);
	render();
});

afterEach(() => act(() => root.unmount()));

describe("SloppyComposer", () => {
	it("sends the message on Enter", async () => {
		await typeAndPressEnter("make it shorter");

		expect(send).toHaveBeenCalledWith("make it shorter");
	});

	it("keeps writing on Shift+Enter instead of sending half a message", async () => {
		await typeAndPressEnter("make it shorter", { shiftKey: true });

		expect(send).not.toHaveBeenCalled();
		expect(textarea()?.value).toBe("make it shorter");
	});

	it("names the attached files to Sloppy, only in the message they were attached to", async () => {
		act(() => attach([CAT.url]));
		act(() => attach([DOG.url]));

		await typeAndPressEnter("make them the heroes");
		await typeAndPressEnter("now shorter");

		expect(send.mock.calls).toEqual([
			["make them the heroes\n[Attached: cat, dog]"],
			["now shorter"],
		]);
	});

	it("says files can be dropped only while they are dragged over it", () => {
		const hint = "Drop files to attach them";
		expect(container.textContent).not.toContain(hint);

		isDraggingOver = true;
		render();

		expect(container.textContent).toContain(hint);
	});

	it("holds the message while a file for it uploads", async () => {
		uploading = ["cat.png"];
		render();

		await typeAndPressEnter("make him the hero");

		expect(send).not.toHaveBeenCalled();
		expect(textarea()?.value).toBe("make him the hero");
	});

	it("keeps the message while Enter confirms an input method's word", async () => {
		await typeAndPressEnter("短く", { isComposing: true });

		expect(send).not.toHaveBeenCalled();
		expect(textarea()?.value).toBe("短く");
	});

	it("hands on a message sent while Sloppy is still on the last one", async () => {
		loading = true;
		render();

		await typeAndPressEnter("make it shorter");

		expect(send).toHaveBeenCalledWith("make it shorter");
		expect(textarea()?.value).toBe("");
	});

	it("stops the turn Sloppy is on", async () => {
		loading = true;
		render();

		await click('button[aria-label="Stop Sloppy"]');

		expect(stop).toHaveBeenCalledOnce();
	});
});
