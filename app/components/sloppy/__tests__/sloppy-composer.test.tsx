// @vitest-environment happy-dom

import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, type ReactNode } from "react";
import { createRoot, type Root } from "react-dom/client";
import type { TextUIPart } from "ai";
import { createStore } from "zustand/vanilla";
import { TooltipProvider } from "@/components/ui/tooltip";
import { type } from "@/app/components/canvas/__tests__/_mount";
import { SloppyComposer } from "../sloppy-composer";

const send = vi.fn();
let loading = false;
const queue = createStore<TextUIPart[]>(() => []);

vi.mock("../sloppy-provider", () => ({
	useSloppy: () => ({ send, stop: vi.fn(), loading, queue }),
}));
vi.mock("@/app/components/models/text-model-select", () => ({
	TextModelSelect: () => null,
}));
vi.mock("@/app/components/canvas/elements/media-picker", () => ({
	useMediaPicker: () => ({ upload: { uploading: [] } }),
	MediaPickerPopover: ({ children }: { children: ReactNode }) => children,
}));
vi.mock("@/lib/connectors/use-default-models", () => ({
	useDefaultModels: () => ({ text: "claude-opus-5-5" }),
}));
vi.mock("@/lib/project/use-project", () => ({
	useProject: (select: (state: object) => unknown) =>
		select({ media: [], updateModels: vi.fn() }),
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
	send.mockReset();
	loading = false;
	queue.setState([], true);
	root = createRoot(container);
	render();
});

afterEach(() => act(() => root.unmount()));

describe("SloppyComposer", () => {
	it("sends the message on Enter", async () => {
		await typeAndPressEnter("make it shorter", false);

		expect(send).toHaveBeenCalledWith("make it shorter");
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

	it("lists what is queued, each with a way to remove it", () => {
		const cat: TextUIPart = { type: "text", text: "add a cat" };
		const dog: TextUIPart = { type: "text", text: "add a dog" };
		act(() => queue.setState([cat, dog], true));

		const items = [...container.querySelectorAll("li")];
		expect(items.map((item) => item.textContent)).toEqual([
			"add a cat",
			"add a dog",
		]);

		act(() => items[1]?.querySelector("button")?.click());
		expect(queue.getState()).toEqual([cat]);
	});
});
