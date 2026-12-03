// @vitest-environment happy-dom

import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { useFileUpload } from "../use-file-upload";

const { uploadFile, landings } = vi.hoisted(() => {
	const landings: (() => void)[] = [];
	const uploadFile = vi.fn(
		(_kind: string, file: File) =>
			new Promise<string>((resolve) =>
				landings.push(() => resolve(`https://blob/${file.name}`)),
			),
	);
	return { uploadFile, landings };
});
vi.mock("../upload-file", () => ({ uploadFile }));

const PNG_HEADER = new Uint8Array([
	0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 0x0d, 0x49, 0x48,
	0x44, 0x52,
]);
const onUpload = vi.fn();
const container = document.body.appendChild(document.createElement("div"));
let root: Root;

function Probe() {
	const { inputElement, uploading } = useFileUpload({
		kinds: ["image", "video", "audio"],
		multiple: true,
		onUpload,
	});
	return (
		<>
			{inputElement}
			<output>{uploading.map((file) => file.kind).join(",")}</output>
		</>
	);
}

beforeEach(() => {
	landings.length = 0;
	root = createRoot(container);
	act(() => root.render(<Probe />));
});

afterEach(() => {
	act(() => root.unmount());
});

const uploading = () => container.querySelector("output")?.textContent;

async function choose(...files: File[]) {
	const input = container.querySelector("input");
	if (!input) throw new Error("no file input rendered");
	Object.defineProperty(input, "files", { value: files, configurable: true });
	await act(async () =>
		input.dispatchEvent(new Event("change", { bubbles: true })),
	);
}

it("names the kind of each file still uploading until it lands", async () => {
	await choose(
		new File([new TextEncoder().encode("RIFF\0\0\0\0WAVE")], "theme.wav"),
		new File([PNG_HEADER], "pic.png"),
	);

	expect(uploading()).toBe("audio,image");

	await act(async () => landings.forEach((land) => land()));

	expect(uploading()).toBe("");
	expect(onUpload).toHaveBeenCalledWith([
		{ kind: "audio", name: "theme.wav", url: "https://blob/theme.wav" },
		{ kind: "image", name: "pic.png", url: "https://blob/pic.png" },
	]);
});

function NestedZones() {
	const { dropZoneProps } = useFileUpload({ kinds: ["image"], onUpload });
	return (
		<div {...dropZoneProps}>
			<div data-testid="inner" {...dropZoneProps} />
		</div>
	);
}

function fireOnInnerZone(
	type: "drop" | "paste",
	data: "dataTransfer" | "clipboardData",
	types: string[],
) {
	act(() => root.render(<NestedZones />));
	const inner = container.querySelector('[data-testid="inner"]');
	if (!inner) throw new Error("no inner zone rendered");
	const event = new Event(type, { bubbles: true, cancelable: true });
	Object.defineProperty(event, data, {
		value: { types, files: [new File([PNG_HEADER], "pic.png")] },
	});
	act(() => inner.dispatchEvent(event));
	return event;
}

it("uploads a file dropped on a zone inside another zone once", async () => {
	fireOnInnerZone("drop", "dataTransfer", ["Files"]);
	await vi.waitFor(() => expect(uploadFile).toHaveBeenCalled());
	await new Promise((resolve) => setTimeout(resolve));

	expect(uploadFile).toHaveBeenCalledTimes(1);
});

it("uploads a pasted file once", async () => {
	fireOnInnerZone("paste", "clipboardData", ["Files"]);
	await vi.waitFor(() => expect(uploadFile).toHaveBeenCalled());
	await new Promise((resolve) => setTimeout(resolve));

	expect(uploadFile).toHaveBeenCalledTimes(1);
});

it("pastes text copied from Word as text, not as the picture beside it", () => {
	const paste = fireOnInnerZone("paste", "clipboardData", [
		"text/plain",
		"text/html",
		"text/rtf",
		"Files",
	]);

	expect(paste.defaultPrevented).toBe(false);
	expect(uploadFile).not.toHaveBeenCalled();
});
