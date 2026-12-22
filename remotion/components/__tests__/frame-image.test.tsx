import { renderToStaticMarkup } from "react-dom/server";
import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("remotion", () => ({
	AnimatedImage: () => <i data-kind="decoded" />,
	Img: () => <i data-kind="drawn" />,
}));

beforeEach(() => {
	vi.resetModules();
	vi.stubGlobal("ImageDecoder", class {});
});

async function rendered(src: string) {
	const { FrameImage } = await import("../frame-image");
	return renderToStaticMarkup(<FrameImage src={src} style={{}} />);
}

describe("FrameImage", () => {
	it("decodes a raster image frame by frame", async () => {
		expect(await rendered("https://store/a/output.gif")).toContain("decoded");
	});

	it("leaves an SVG to the browser, since ImageDecoder cannot read one", async () => {
		expect(await rendered("https://store/a/output.svg?v=1")).toContain("drawn");
	});

	it("draws with the browser where it has no ImageDecoder", async () => {
		vi.stubGlobal("ImageDecoder", undefined);
		expect(await rendered("https://store/a/output.gif")).toContain("drawn");
	});
});
