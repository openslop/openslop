import { describe, expect, it } from "vitest";
import {
	trimmableEdges,
	trimClip,
	playedTrim,
	trimEdge,
	trimPointSec,
	trimCaptions,
} from "../clip-trim";
import { toCaption } from "@/lib/captions/word-captions";
import { blankScene } from "../blank-scene";
import { MIN_DURATION_SEC, type ResolvedElement } from "../types";

const el = (over: Partial<ResolvedElement>): ResolvedElement => ({
	id: "v1",
	type: "video",
	role: "foreground",
	layer: "visual",
	sceneId: "s1",
	sceneNumber: 1,
	prompt: "",
	url: "https://example.com/v1.mp4",
	trimDurationSec: 10,
	mediaDurationSec: 10,
	trimStartSec: 0,
	loops: 1,
	loop: false,
	volume: 10,
	motion: "none",
	...over,
});

describe("trimmableEdges", () => {
	it("trims both edges of media, only the end of a still, and nothing of the blank scene", () => {
		expect(trimmableEdges(el({ mediaDurationSec: 5 }))).toEqual([
			"start",
			"end",
		]);
		const still = el({ type: "image", mediaDurationSec: 0 });
		expect(trimmableEdges(still)).toEqual(["end"]);
		expect(trimmableEdges(blankScene(still))).toEqual([]);
	});
});

describe("trimClip", () => {
	it("plays from its trim start to the end of its media", () => {
		expect(trimClip(10, 3)).toEqual({
			trimStartSec: 3,
			trimDurationSec: 7,
		});
	});

	it("cuts at its trim end", () => {
		expect(trimClip(10, 2, 6).trimDurationSec).toBe(4);
	});

	it("keeps the end at least the minimum after the start", () => {
		expect(trimClip(10, 3, 1).trimDurationSec).toBe(MIN_DURATION_SEC);
	});

	it("resolves a trim end stored past the media to the media's end", () => {
		expect(trimClip(10, 2, 20).trimDurationSec).toBe(8);
	});

	it("plays media shorter than the minimum to its own end", () => {
		expect(trimClip(0.5, 0, 0.2).trimDurationSec).toBe(0.5);
	});

	it("keeps a trim start inside the media, at least the minimum from its end", () => {
		expect(trimClip(10, 50).trimStartSec).toBe(9);
	});

	it("holds a still until its trim end, and for no time of its own without one", () => {
		expect(trimClip(0, 0, 6)).toEqual({ trimStartSec: 0, trimDurationSec: 6 });
		expect(trimClip(0, 0)).toEqual({ trimStartSec: 0, trimDurationSec: 0 });
	});
});

describe("trimEdge", () => {
	const uncut = (over: Partial<ResolvedElement>) => {
		const element = el(over);
		return {
			start: 0,
			element,
			duration: element.trimDurationSec,
			minDuration: 0,
		};
	};
	const clip = uncut({ trimStartSec: 2, trimDurationSec: 5 });

	it("lengthens and shortens from the end, keeping the start", () => {
		expect(trimEdge(clip, "end", -2)).toEqual({
			trimStartSec: 2,
			trimDurationSec: 3,
		});
		expect(trimEdge(clip, "end", 1)).toEqual({
			trimStartSec: 2,
			trimDurationSec: 6,
		});
	});

	it("stops the end at the media's last frame and at the minimum", () => {
		expect(trimEdge(clip, "end", 50).trimDurationSec).toBe(8);
		expect(trimEdge(clip, "end", -50).trimDurationSec).toBe(1);
	});

	it("stops the end at the last frame from the in-point, not from the media's start", () => {
		expect(
			trimEdge(uncut({ trimStartSec: 6, trimDurationSec: 4 }), "end", 50)
				.trimDurationSec,
		).toBe(4);
	});

	it("moves the in-point with the start edge, shortening the clip as much", () => {
		expect(trimEdge(clip, "start", 1)).toEqual({
			trimStartSec: 3,
			trimDurationSec: 4,
		});
		expect(trimEdge(clip, "start", -1)).toEqual({
			trimStartSec: 1,
			trimDurationSec: 6,
		});
	});

	it("leaves a clip shorter than the minimum as it is when neither edge moves", () => {
		const trim = { trimStartSec: 0, trimDurationSec: 0.5 };
		const short = uncut({ ...trim, mediaDurationSec: 0.5 });
		expect(trimEdge(short, "end", 0)).toEqual(trim);
		expect(trimEdge(short, "start", 0)).toEqual(trim);
		expect(trimEdge(short, "end", 5)).toEqual(trim);
	});

	it("grows a clip that plays to the media's end when its start moves back", () => {
		expect(
			trimEdge(uncut({ trimStartSec: 2, trimDurationSec: 8 }), "start", -1),
		).toEqual({ trimStartSec: 1, trimDurationSec: 9 });
	});

	it("uncovers no more than was trimmed off, and keeps the minimum", () => {
		expect(trimEdge(clip, "start", -50)).toEqual({
			trimStartSec: 0,
			trimDurationSec: 7,
		});
		expect(trimEdge(clip, "start", 50)).toEqual({
			trimStartSec: 6,
			trimDurationSec: 1,
		});
	});
});

describe("trimEdge on a still", () => {
	const still = {
		start: 0,
		element: el({ type: "image", mediaDurationSec: 0, trimDurationSec: 0 }),
		duration: 4,
		minDuration: 4,
	};

	it("holds the end as long as it's dragged", () => {
		expect(trimEdge(still, "end", 20)).toEqual({
			trimStartSec: 0,
			trimDurationSec: 24,
		});
	});

	it("never holds it shorter than its scene needs", () => {
		expect(trimEdge(still, "end", -3).trimDurationSec).toBe(4);
	});
});

describe("trimEdge on a clip the layout cuts short", () => {
	const cut = {
		start: 0,
		element: el({ trimDurationSec: 60, mediaDurationSec: 60 }),
		duration: 30,
		minDuration: 0,
		maxDuration: 30,
	};

	it("trims the end from where it's drawn, not past the cut", () => {
		expect(trimEdge(cut, "end", -10).trimDurationSec).toBe(20);
	});

	it("can't run the end past the cut", () => {
		expect(trimEdge(cut, "end", 10).trimDurationSec).toBe(30);
	});

	it("keeps a clip cut under the minimum where it's drawn", () => {
		const short = { ...cut, duration: 0.6, maxDuration: 0.6 };
		expect(trimEdge(short, "end", 0).trimDurationSec).toBe(0.6);
	});

	it("moves the in-point and still fills the span, as the layout will", () => {
		expect(trimEdge(cut, "start", 5)).toEqual({
			trimStartSec: 5,
			trimDurationSec: 30,
		});
	});
});

describe("trimPointSec", () => {
	it("places each edge in the media", () => {
		const trim = { trimStartSec: 2, trimDurationSec: 5 };
		expect(trimPointSec(trim, "start")).toBe(2);
		expect(trimPointSec(trim, "end")).toBe(7);
	});
});

describe("trimCaptions", () => {
	it("counts words from the trim start and drops the ones cut before it", () => {
		expect(
			trimCaptions([toCaption("cut", 0, 1), toCaption("kept", 1.5, 2)], {
				trimStartSec: 1.25,
				trimDurationSec: 10,
			}),
		).toEqual({ trimIndexOffset: 1, words: [toCaption("kept", 0.25, 0.75)] });
	});

	it("drops a word the cut lands in, so no word starts before the clip", () => {
		expect(
			trimCaptions([toCaption("halved", 0.2, 0.6), toCaption("kept", 1, 1.5)], {
				trimStartSec: 0.3,
				trimDurationSec: 10,
			}),
		).toEqual({ trimIndexOffset: 1, words: [toCaption("kept", 0.7, 1.2)] });
	});

	it("drops the words the end trim cuts or leaves out", () => {
		expect(
			trimCaptions(
				[
					toCaption("kept", 0, 1),
					toCaption("halved", 1.5, 2.5),
					toCaption("after", 3, 4),
				],
				{ trimStartSec: 0, trimDurationSec: 2 },
			),
		).toEqual({ trimIndexOffset: 0, words: [toCaption("kept", 0, 1)] });
	});

	it("places the kept words among the element's own whichever ends the trim cuts", () => {
		expect(
			trimCaptions(
				[
					toCaption("before", 0, 1),
					toCaption("kept", 1, 2),
					toCaption("after", 2, 3),
					toCaption("last", 3, 4),
				],
				{ trimStartSec: 1, trimDurationSec: 1 },
			),
		).toEqual({ trimIndexOffset: 1, words: [toCaption("kept", 0, 1)] });
	});
});

describe("playedTrim", () => {
	it("opens at the element's in-point and runs as long as it plays", () => {
		const element = el({ trimStartSec: 2, trimDurationSec: 60 });
		expect(
			playedTrim({ start: 0, element, duration: 30, minDuration: 0 }),
		).toEqual({ trimStartSec: 2, trimDurationSec: 30 });
	});
});
