import { describe, expect, it } from "vitest";
import type { ContentType } from "@/lib/canvas/types";
import type { ResolvedElement } from "@/lib/render/types";
import { layoutOf } from "@/lib/render/__tests__/_layout";
import { resolvedElement } from "@/lib/render/__tests__/_resolved-element";
import {
	buildCaptionRows,
	buildTimelineRows,
	packLanes,
} from "../timeline-rows";
import { toCaption } from "@/lib/captions/word-captions";
import { lineText } from "@/lib/captions/caption-layout";
import { VideoSettingsSchema } from "@/lib/project/video-settings";

const el = (
	id: string,
	type: ContentType,
	overrides: Partial<ResolvedElement> = {},
) => resolvedElement({ id, type, trimDurationSec: 4, ...overrides });

describe("packLanes", () => {
	const clip = (start: number, duration: number) => ({
		element: el("sfx", "sound"),
		start,
		duration,
		minDuration: 0,
	});

	it("keeps clips that only overlap within the tolerance together", () => {
		expect(packLanes([clip(0, 5), clip(4.7, 3)], 0.5)).toHaveLength(1);
		expect(packLanes([clip(0, 5), clip(4.7, 3)], 0.1)).toHaveLength(2);
	});

	it("reuses a lane once its last clip has ended", () => {
		const lanes = packLanes([clip(0, 2), clip(2, 4), clip(3, 1), clip(7, 1)]);
		expect(lanes.map((lane) => lane.map((c) => c.start))).toEqual([
			[0, 2, 7],
			[3],
		]);
	});
});

describe("buildTimelineRows", () => {
	it("drops lanes that hold nothing", () => {
		const rows = buildTimelineRows(layoutOf([el("a", "image")]));
		expect(rows.map((row) => row.id)).toEqual(["foreground"]);
	});

	it("puts each role in its own lane, in stacking order", () => {
		const layout = layoutOf([
			el("bgm", "music"),
			el("img", "image"),
			el("sfx", "sound"),
			el("voice", "speech"),
		]);
		const rows = buildTimelineRows(layout);
		expect(rows.map((row) => row.id)).toEqual([
			"foreground",
			"overlay",
			"effect",
			"background",
		]);
		expect(rows.map((row) => row.kind)).toEqual([
			"visual",
			"audio",
			"audio",
			"audio",
		]);
	});

	it("merges speech into one lane, ordered by start", () => {
		const layout = layoutOf([
			el("n1", "speech", { trimDurationSec: 2 }),
			el("c1", "speech", { trimDurationSec: 3 }),
			el("n2", "speech", { trimDurationSec: 1 }),
		]);
		const voice = buildTimelineRows(layout).find((row) => row.id === "overlay");
		expect(voice?.clips.map((clip) => clip.element?.id)).toEqual([
			"n1",
			"c1",
			"n2",
		]);
		expect(voice?.clips.map((clip) => clip.start)).toEqual([0, 2, 5]);
	});

	it("expands a looped element into one clip per loop", () => {
		const layout = layoutOf([
			el("bgm", "music", { trimDurationSec: 3, loops: 3 }),
			el("img", "image", { trimDurationSec: 9 }),
		]);
		const music = buildTimelineRows(layout).find(
			(row) => row.id === "background",
		);
		expect(music?.clips).toHaveLength(3);
		expect(music?.clips.map((clip) => clip.key)).toEqual([
			"background-bgm-0",
			"background-bgm-1",
			"background-bgm-2",
		]);
	});

	it("keeps a clip's key when an earlier clip changes length", () => {
		const keysAfter = (openingSec: number) =>
			buildTimelineRows(
				layoutOf([
					el("opening", "video", { trimDurationSec: openingSec }),
					el("closing", "video"),
					el("voice", "speech"),
				]),
			).flatMap((row) => row.clips.map((clip) => clip.key));
		expect(keysAfter(2)).toEqual(keysAfter(4));
	});

	it("keeps scenes on one lane, overlapping by the cross-fade", () => {
		const layout = layoutOf(
			[
				el("a", "image", { trimDurationSec: 5 }),
				el("b", "image", { trimDurationSec: 5 }),
				el("c", "image", { trimDurationSec: 5 }),
			],
			{ transitionType: "fade" },
		);
		const rows = buildTimelineRows(layout);
		expect(rows.filter((row) => row.id === "foreground")).toHaveLength(1);
		const [a, b] = rows[0].clips;
		expect(a.start + a.duration - b.start).toBeCloseTo(
			layout.transitionDurationSec,
		);
	});

	it("splits overlapping sounds into a lane each", () => {
		const layout = layoutOf([
			el("img", "image", { trimDurationSec: 10 }),
			el("s1", "sound", { trimDurationSec: 6 }),
			el("s2", "sound", { trimDurationSec: 6 }),
		]);
		const effects = buildTimelineRows(layout).filter(
			(row) => row.id === "effect",
		);
		expect(effects).toHaveLength(2);
		expect(effects.map((row) => row.key)).toEqual(["effect-0", "effect-1"]);
	});
});

describe("buildCaptionRows", () => {
	const words = ["one", "two", "three"].map((text, at) =>
		toCaption(text, at, at + 1),
	);
	const speech = el("n", "speech", {
		captions: words,
	});
	const twoPerLine = (...elements: ResolvedElement[]) => {
		const { captionStyle } = VideoSettingsSchema.parse({});
		return layoutOf(elements, {
			captionStyle: { ...captionStyle, lineMs: 1500 },
		});
	};

	it("lays one clip per line, the last ending with its last word", () => {
		const [row] = buildCaptionRows(twoPerLine(el("a", "image"), speech));
		expect(
			row.clips.map(({ start, duration, line }) => ({
				start,
				duration,
				text: lineText(line),
			})),
		).toEqual([
			{ start: 0, duration: 2, text: "one two" },
			{ start: 2, duration: 1, text: "three" },
		]);
	});

	it("keeps a line's key when an earlier clip changes length", () => {
		const keysAfter = (openingSec: number) =>
			buildCaptionRows(
				twoPerLine(
					el("opening", "image", { trimDurationSec: openingSec }),
					el("a", "image"),
					speech,
				),
			).flatMap((row) => row.clips.map((clip) => clip.key));
		expect(keysAfter(2)).toEqual(keysAfter(4));
	});

	it("keys a caption line apart from the clip it captions", () => {
		const layout = twoPerLine(el("a", "image"), speech);
		const clipKeys = buildTimelineRows(layout).flatMap((row) =>
			row.clips.map((clip) => clip.key),
		);
		const [row] = buildCaptionRows(layout);
		for (const { key } of row.clips) expect(clipKeys).not.toContain(key);
	});
});
