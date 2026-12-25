// @vitest-environment happy-dom

import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { content, fakeDocument } from "@/lib/project/__tests__/_document";
import { CanvasHistory } from "@/lib/project/canvas-history";
import { CanvasHistoryProvider } from "@/lib/project/canvas-history-provider";
import { CanvasVersionBanner } from "../canvas-version-banner";
import { clickButton, mountOnCanvas } from "./_mount";

const unsaved = () => Promise.reject(new Error("this test saves nothing"));

const banner = () => document.querySelector('[role="status"]')?.textContent;

let project: ReturnType<typeof fakeDocument>;
let canvas: ReturnType<typeof mountOnCanvas>;

beforeEach(async () => {
	project = fakeDocument("latest script");
	const history = new CanvasHistory(
		{
			list: async () => [],
			read: async () => content("older script"),
			create: unsaved,
			update: unsaved,
		},
		project,
	);
	await history.preview("v1");
	canvas = mountOnCanvas();
	canvas.render(
		<CanvasHistoryProvider history={history}>
			<CanvasVersionBanner />
		</CanvasHistoryProvider>,
	);
});
afterEach(() => canvas.unmount());

describe("CanvasVersionBanner", () => {
	it("keeps the version on screen on Restore", async () => {
		await clickButton("Restore this version");

		expect(project.current().script).toBe("older script");
		expect(banner()).toBe("");
	});

	it("goes back to the latest script on return to latest", async () => {
		await clickButton("return to latest");

		expect(project.current().script).toBe("latest script");
		expect(banner()).toBe("");
	});
});
