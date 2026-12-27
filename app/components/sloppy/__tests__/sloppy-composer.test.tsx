// @vitest-environment happy-dom

import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, type ReactNode } from "react";
import { createRoot, type Root } from "react-dom/client";
import { TooltipProvider } from "@/components/ui/tooltip";
import { click, type } from "@/app/components/canvas/__tests__/_mount";
import { SloppyComposer } from "../sloppy-composer";
import { UnsentMessageProvider } from "../unsent-message-provider";

const send = vi.fn();
const stop = vi.fn();
let loading = false;
let attach: (urls: string[]) => void;

const CAT = { name: "cat", kind: "image", url: "https://blob/cat.png" };

vi.mock("../sloppy-provider", () => ({
	useSloppy: () => ({ send, stop, loading }),
}));
vi.mock("@/app/components/models/text-model-select", () => ({
	TextModelSelect: () => null,
}));
vi.mock("@/app/components/canvas/elements/media-picker", () => ({
	useMediaPicker: ({ onPickMany }: { onPickMany: typeof attach }) => {
		attach = onPickMany;
		return { upload: { uploading: [] } };
	},
	MediaPickerPopover: ({ children }: { children: ReactNode }) => children,
}));
vi.mock("@/app/components/canvas/elements/asset-tiles", () => ({
	LibraryMediaTile: () => null,
}));
vi.mock("@/lib/project/use-project", () => ({
	useProject: (select: (state: object) => unknown) => select({ media: [CAT] }),
}));

const container = document.body.appendChild(document.createElement("div"));
let root: Root;

const textarea = () =>
	container.querySelector<HTMLTextAreaElement>(
		'textarea[aria-label="Message Sloppy"]',
	);

async function typeAndPressEnter(text: string, isComposing: boolean) {
	const input = textarea();
	if (!input) throw new Error("No composer");
	await type(input, text);
	act(() => {
		input.dispatchEvent(
			new KeyboardEvent("keydown", {
				key: "Enter",
				isComposing,
				bubbles: true,
			}),
		);
	});
}

function render({ open = true } = {}) {
	act(() =>
		root.render(
			<TooltipProvider>
				<UnsentMessageProvider>
					{open && <SloppyComposer />}
				</UnsentMessageProvider>
			</TooltipProvider>,
		),
	);
}

beforeEach(() => {
	loading = false;
	root = createRoot(container);
	render();
});

afterEach(() => act(() => root.unmount()));

describe("SloppyComposer", () => {
	it("sends the message on Enter", async () => {
		await typeAndPressEnter("make it shorter", false);

		expect(send).toHaveBeenCalledWith("make it shorter");
	});

	it("names the attached files to Sloppy, only in the message they were attached to", async () => {
		act(() => attach([CAT.url]));

		await typeAndPressEnter("make him the hero", false);
		await typeAndPressEnter("now shorter", false);

		expect(send.mock.calls).toEqual([
			["make him the hero\n[Attached: cat]"],
			["now shorter"],
		]);
	});

	it("keeps an unsent message and its files while another panel is open", async () => {
		const input = textarea();
		if (!input) throw new Error("No composer");
		await type(input, "make him the hero");
		act(() => attach([CAT.url]));

		render({ open: false });
		render();
		await click('button[aria-label="Send to Sloppy"]');

		expect(send).toHaveBeenCalledWith("make him the hero\n[Attached: cat]");
	});

	it("keeps the message while Enter confirms an input method's word", async () => {
		await typeAndPressEnter("短く", true);

		expect(send).not.toHaveBeenCalled();
		expect(textarea()?.value).toBe("短く");
	});

	it("hands on a message sent while Sloppy is still on the last one", async () => {
		loading = true;
		render();

		await typeAndPressEnter("make it shorter", false);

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
