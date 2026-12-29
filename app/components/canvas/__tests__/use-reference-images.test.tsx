// @vitest-environment happy-dom

import { act } from "react";
import { afterEach, expect, it } from "vitest";
import { stored } from "@/lib/canvas/__tests__/_assets";
import { referenceUrls } from "@/lib/canvas/assets";
import { useReferenceImages } from "../hooks/use-reference-images";
import { clickButton, mountOnCanvas } from "./_mount";

const upload = Promise.withResolvers<string>();

function AddReferences() {
	const { add } = useReferenceImages();
	return (
		<>
			<button onClick={() => void upload.promise.then((url) => add([url]))}>
				Upload
			</button>
			<button onClick={() => add([stored("picked.png")])}>Pick</button>
		</>
	);
}

let canvas: ReturnType<typeof mountOnCanvas>;
afterEach(() => canvas.unmount());

it("keeps a reference added while an earlier one was still uploading", async () => {
	canvas = mountOnCanvas();
	canvas.render(<AddReferences />);

	await clickButton("Upload");
	await clickButton("Pick");
	await act(async () => upload.resolve(stored("uploaded.png")));

	expect(referenceUrls(canvas.editor.children)).toEqual([
		stored("picked.png"),
		stored("uploaded.png"),
	]);
});
