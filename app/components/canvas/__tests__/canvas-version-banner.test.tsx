// @vitest-environment happy-dom

import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { CanvasVersionBanner } from "../canvas-version-banner";
import { clickButton, mountOnCanvas } from "./_mount";

const project = vi.hoisted(() => ({ script: "" }));

vi.mock("@/lib/project/canvas-history-provider", () => ({
	useCanvasHistory: () => ({
		restore: () => {
			project.script = "the old version, edited";
		},
		backToLatest: () => {
			project.script = "the latest script";
		},
	}),
	useCanvasHistoryState: () => ({ versions: [], previewId: "v1" }),
}));

let canvas: ReturnType<typeof mountOnCanvas>;
beforeEach(() => {
	canvas = mountOnCanvas();
	canvas.render(<CanvasVersionBanner />);
});
afterEach(() => canvas.unmount());

describe("CanvasVersionBanner", () => {
	it("keeps the old version and the edits made to it on Restore", async () => {
		await clickButton("Restore this version");

		expect(project.script).toBe("the old version, edited");
	});

	it("brings the latest script back on return to latest", async () => {
		await clickButton("return to latest");

		expect(project.script).toBe("the latest script");
	});
});
