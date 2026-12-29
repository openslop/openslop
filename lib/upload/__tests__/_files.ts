import { act } from "react";

/** A file whose bytes read as a PNG, which is how an upload tells its kind. */
export const pngFile = (name: string) =>
	new File(
		[
			new Uint8Array([
				0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 0x0d, 0x49,
				0x48, 0x44, 0x52,
			]),
		],
		name,
	);

/** Picks files in the first file input of `container`, as the browser's file dialog does. */
export async function chooseFiles(container: HTMLElement, ...files: File[]) {
	const input = container.querySelector<HTMLInputElement>('input[type="file"]');
	if (!input) throw new Error("no file input rendered");
	Object.defineProperty(input, "files", { value: files, configurable: true });
	await act(async () =>
		input.dispatchEvent(new Event("change", { bubbles: true })),
	);
}
