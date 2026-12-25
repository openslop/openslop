// @vitest-environment happy-dom

import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { CanvasVersionBanner } from "../canvas-version-banner";
import { clickButton, mountOnCanvas } from "./_mount";

const history = vi.hoisted(() => ({
	restore: vi.fn(),
	backToLatest: vi.fn(),
}));
vi.mock("@/lib/project/canvas-history-provider", () => ({
	useCanvasHistory: () => history,
	useCanvasHistoryState: () => ({ versions: [], previewId: "v1" }),
}));

let canvas: ReturnType<typeof mountOnCanvas>;
beforeEach(() => {
	canvas = mountOnCanvas();
	canvas.render(<CanvasVersionBanner />);
});
afterEach(() => canvas.unmount());

describe("CanvasVersionBanner", () => {
	it("keeps the version on screen on Restore", async () => {
		await clickButton("Restore this version");

		expect(history.restore).toHaveBeenCalledOnce();
		expect(history.backToLatest).not.toHaveBeenCalled();
	});

	it("goes back to the latest script on return to latest", async () => {
		await clickButton("return to latest");

		expect(history.backToLatest).toHaveBeenCalledOnce();
		expect(history.restore).not.toHaveBeenCalled();
	});
});
