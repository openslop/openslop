// @vitest-environment happy-dom

import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act } from "react";
import { Editor } from "slate";
import { ZERO_WIDTH_SPACE } from "@/lib/canvas/constants";
import { volumeToGain } from "@/lib/canvas/element-attributes";
import type { ContentElement } from "@/lib/canvas/types";
import { TooltipProvider } from "@/components/ui/tooltip";
import { inputsFor } from "@/lib/generation/__tests__/_graph";
import { totalCostUsd, type ElementVersion } from "@/lib/generation/versions";
import type { ElementVersionHistory } from "@/app/components/canvas/hooks/use-element-history";
import { content, scene } from "@/app/components/canvas/__tests__/_fixtures";
import { click, mountOnCanvas } from "@/app/components/canvas/__tests__/_mount";
import { ElementHistoryPopover } from "../element-history-popover";

const loadHistory = vi.fn();
let history: ElementVersionHistory;
vi.mock("@/app/components/canvas/hooks/use-element-history", () => ({
	useElementHistory: () => history,
	useElementHistoryCostUsd: () => totalCostUsd(history.versions),
	useLoadElementHistory: () => loadHistory,
}));
vi.mock("@/lib/components/waveform-bars", () => ({
	WaveformBars: () => null,
}));
let element: ContentElement;
vi.mock("../generate-controls-context", () => ({
	useGenerateControls: () => ({ element }),
}));
const restoreVersion = vi.fn();
vi.mock("@/lib/generation/generation-queue-provider", () => ({
	useGenerationQueue: () => ({ restoreVersion }),
}));

let canvas: ReturnType<typeof mountOnCanvas>;

beforeEach(() => {
	history = { versions: [], status: "failed", activeIndex: -1 };
	element = {
		...content("sound"),
		layoutAttributes: { volume: "4" },
	};
	canvas = mountOnCanvas();
	renderPopover();
});

function renderPopover() {
	canvas.render(
		<TooltipProvider>
			<ElementHistoryPopover elementId="el-1" />
		</TooltipProvider>,
	);
}

type ReadyElementVersion = Extract<ElementVersion, { state: "ready" }>;

const audioVersion = (prompt: string): ReadyElementVersion => ({
	state: "ready",
	id: prompt,
	elementId: "el-1",
	createdAt: "2026-01-01T00:00:00.000Z",
	connectorType: "sfx",
	elementType: "sound",
	inputs: inputsFor(prompt),
	result: { audioUrl: `https://audio/${prompt}.mp3`, durationSec: 2 },
	pinned: false,
});

const videoVersion = (prompt: string): ReadyElementVersion => ({
	...audioVersion(prompt),
	connectorType: "video",
	elementType: "video",
	result: { videoUrl: `https://video/${prompt}.mp4`, durationSec: 5 },
});

afterEach(() => canvas.unmount());

describe("ElementHistoryPopover", () => {
	it("shows each version's cost and the total in the header", async () => {
		const costing = (prompt: string, costUsd?: number): ElementVersion => {
			const version = videoVersion(prompt);
			return { ...version, result: { ...version.result, costUsd } };
		};
		history = {
			versions: [costing("a", 0.25), costing("b"), costing("c", 0.12)],
			status: "ready",
			activeIndex: 2,
		};
		renderPopover();
		await click('button[aria-label="Generation history"]');

		const badges = Array.from(
			document.body.querySelectorAll('[data-slot="badge"]'),
			(badge) => badge.textContent,
		);
		expect(badges).toEqual(["Total$0.37", "Cost$0.12", "Cost$0.25"]);
	});

	it("lists a failed version with its error and nothing to play", async () => {
		const { result: _result, pinned: _pinned, ...attempt } = audioVersion("a");
		history = {
			versions: [{ ...attempt, state: "failed", error: "Out of credits" }],
			status: "ready",
			activeIndex: 0,
		};
		renderPopover();
		await click('button[aria-label="Generation history"]');

		const row = document.body.querySelector("li");
		expect(row?.textContent).toContain("Failed");
		expect(row?.textContent).toContain("Out of credits");
		expect(row?.querySelector("audio")).toBeNull();
	});

	it("announces a failed read and offers to try again without closing", async () => {
		await click('button[aria-label="Generation history"]');
		expect(loadHistory).toHaveBeenCalledWith("el-1");
		expect(document.body.querySelector('[role="alert"]')?.textContent).toBe(
			"Could not load history.",
		);

		const retry = Array.from(document.body.querySelectorAll("button")).find(
			(button) => button.textContent === "Try again",
		);
		if (!retry) throw new Error("no Try again button");
		await act(async () => retry.click());
		expect(loadHistory).toHaveBeenCalledTimes(2);
		expect(document.body.querySelector('[role="dialog"]')).not.toBeNull();
	});

	it("restores a version onto the queue and the element's prompt, then closes", async () => {
		canvas.unmount();
		canvas = mountOnCanvas([
			scene([content("video", "el-1", "harbor at dusk")]),
		]);
		history = {
			versions: [videoVersion("harbor"), videoVersion("harbor at dusk")],
			status: "ready",
			activeIndex: 1,
		};
		renderPopover();
		await click('button[aria-label="Generation history"]');

		await click('button[aria-label="Use this version"]');

		const [version] = history.versions;
		expect(restoreVersion).toHaveBeenCalledWith(version);
		expect(Editor.string(canvas.editor, [0, 0])).toBe(
			`${ZERO_WIDTH_SPACE}harbor`,
		);
		expect(document.body.querySelector('[role="dialog"]')).toBeNull();
	});

	it("plays each audio version at the element's volume, following a change", async () => {
		history = {
			versions: [audioVersion("door"), audioVersion("door slam")],
			status: "ready",
			activeIndex: 1,
		};
		renderPopover();
		await click('button[aria-label="Generation history"]');

		const players = () => Array.from(document.body.querySelectorAll("audio"));
		expect(players().map((audio) => audio.volume)).toEqual([
			volumeToGain(4),
			volumeToGain(4),
		]);

		element = {
			...content("sound"),
			layoutAttributes: { volume: "8" },
		};
		renderPopover();
		expect(players().map((audio) => audio.volume)).toEqual([
			volumeToGain(8),
			volumeToGain(8),
		]);
	});

	it("plays a version full size over the history, which stays open behind it", async () => {
		history = {
			versions: [videoVersion("harbor"), videoVersion("harbor at dusk")],
			status: "ready",
			activeIndex: 1,
		};
		renderPopover();
		await click('button[aria-label="Generation history"]');
		await click('button[aria-label="View version 1 larger"]');

		const [popover, viewer] = Array.from(
			document.body.querySelectorAll('[role="dialog"]'),
		);
		expect(popover?.getAttribute("aria-label")).toBe("Generation history");
		const video = viewer?.querySelector("video");
		expect(video?.getAttribute("src")).toBe("https://video/harbor.mp4");
		expect(video?.controls).toBe(true);
	});

	it("closes the viewer on Escape and keeps the history open", async () => {
		history = {
			versions: [videoVersion("harbor")],
			status: "ready",
			activeIndex: 0,
		};
		renderPopover();
		await click('button[aria-label="Generation history"]');
		const view = 'button[aria-label="View version 1 larger"]';
		document.body.querySelector<HTMLElement>(view)?.focus();
		await click(view);
		await act(async () => {
			document.activeElement?.dispatchEvent(
				new KeyboardEvent("keydown", { key: "Escape", bubbles: true }),
			);
		});
		await act(() => new Promise((resolve) => setTimeout(resolve)));

		const dialogs = Array.from(
			document.body.querySelectorAll('[role="dialog"]'),
		);
		expect(dialogs.map((dialog) => dialog.getAttribute("aria-label"))).toEqual([
			"Generation history",
		]);
		expect(document.activeElement).toBe(document.body.querySelector(view));
	});
});
