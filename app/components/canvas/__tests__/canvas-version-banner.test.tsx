// @vitest-environment happy-dom

import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { CanvasHistory } from "@/lib/project/canvas-history";
import { CanvasHistoryProvider } from "@/lib/project/canvas-history-provider";
import type { SavedProject } from "@/lib/project/saved-project";
import { ProjectDataSchema } from "@/lib/project/store";
import { CanvasVersionBanner } from "../canvas-version-banner";
import { clickButton, mountOnCanvas } from "./_mount";

const project = (script: string): SavedProject => ({
	script,
	store: ProjectDataSchema.parse({}),
	generation: {},
});
const unsaved = () => Promise.reject(new Error("this test saves nothing"));

let live: SavedProject;
let history: CanvasHistory;
let canvas: ReturnType<typeof mountOnCanvas>;

beforeEach(async () => {
	live = project("latest script");
	history = new CanvasHistory(
		{
			list: async () => [],
			read: async () => project("older script"),
			create: unsaved,
			update: unsaved,
		},
		{
			read: () => ({ ...live, name: "Untitled", thumbnail_url: null }),
			write: (next) => {
				live = next;
			},
		},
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

		expect(live.script).toBe("older script");
		expect(history.getState().previewId).toBeNull();
	});

	it("goes back to the latest script on return to latest", async () => {
		await clickButton("return to latest");

		expect(live.script).toBe("latest script");
		expect(history.getState().previewId).toBeNull();
	});
});
