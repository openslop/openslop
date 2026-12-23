// @vitest-environment happy-dom

import { describe, expect, it, vi } from "vitest";
import { act } from "react";
import { createRoot } from "react-dom/client";

const image = vi.hoisted(() => ({ url: "" }));
vi.mock("@/app/components/canvas/hooks/use-image-asset", () => ({
	useImageAsset: () => image,
}));

import { NamedAssetImage } from "../named-asset-image";

class LoadedImage {
	src = "";
	complete = true;
	naturalWidth = 1;
	addEventListener() {}
	removeEventListener() {}
}

describe("NamedAssetImage after its image goes away", () => {
	it("brings the placeholder back, as when undo unpicks a character", () => {
		vi.stubGlobal("Image", LoadedImage);
		const container = document.createElement("div");
		const root = createRoot(container);

		image.url = "https://example.com/a.png";
		act(() => root.render(<NamedAssetImage name="Hero" />));
		expect(container.querySelector("img")).not.toBeNull();

		image.url = "";
		act(() => root.render(<NamedAssetImage />));
		expect(container.innerHTML).toContain("--user-icon");

		act(() => root.unmount());
	});
});
