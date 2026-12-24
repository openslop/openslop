// @vitest-environment happy-dom

import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, type ReactNode } from "react";
import { createRoot, type Root } from "react-dom/client";
import { TooltipProvider } from "@/components/ui/tooltip";
import { type } from "@/app/components/canvas/__tests__/_mount";
import { SloppyComposer } from "../sloppy-composer";

const send = vi.fn();
let loading = false;

vi.mock("../sloppy-provider", () => ({
	useSloppy: () => ({ send, stop: vi.fn(), loading }),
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
const project = vi.hoisted(() => ({
	yoloMode: false,
	setYoloMode: vi.fn(),
}));

vi.mock("@/lib/project/use-project", () => ({
	useProject: (select: (state: object) => unknown) =>
		select({ media: [], updateModels: vi.fn(), ...project }),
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
	project.yoloMode = false;
	project.setYoloMode.mockReset();
	loading = false;
	root = createRoot(container);
	render();
});

const yoloToggle = () => {
	const button = container.querySelector<HTMLButtonElement>(
		'button[aria-label="YOLO mode"]',
	);
	if (!button) throw new Error("No YOLO toggle");
	return button;
};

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

	it("turns YOLO mode on from its toggle, which reads as unpressed while off", () => {
		expect(yoloToggle().getAttribute("aria-pressed")).toBe("false");

		act(() => yoloToggle().click());

		expect(project.setYoloMode).toHaveBeenCalledWith(true);
	});

	it("reads as pressed while YOLO mode is on, and turns it off", () => {
		project.yoloMode = true;
		render();

		expect(yoloToggle().getAttribute("aria-pressed")).toBe("true");
		act(() => yoloToggle().click());
		expect(project.setYoloMode).toHaveBeenCalledWith(false);
	});

	it("hands on a message sent while Sloppy is still on the last one", async () => {
		loading = true;
		render();

		await typeAndPressEnter("make it shorter", false);

		expect(send).toHaveBeenCalledWith("make it shorter");
		expect(textarea()?.value).toBe("");
	});
});
