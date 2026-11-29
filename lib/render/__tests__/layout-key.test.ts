import { describe, expect, it } from "vitest";
import {
	SCENE_TYPE,
	type ContentElement,
	type Scene,
} from "@/lib/canvas/types";
import { EMPTY_SNAPSHOT } from "@/lib/generation/snapshots";
import { getLayoutKey } from "../layout-key";
import { splitAttributes } from "@/lib/canvas/element-attributes";

const generated = { ...EMPTY_SNAPSHOT, result: { durationSec: 1 } };

/** The key with every element generated, except the ids in `pending`. */
const keyOf = (nodes: Scene[], pending: string[] = []) =>
	getLayoutKey(nodes, (id) =>
		pending.includes(id) ? EMPTY_SNAPSHOT : generated,
	);

function el(
	id: string,
	attributes: Record<string, string> = {},
	type: ContentElement["type"] = "sound",
): ContentElement {
	return {
		id,
		type,
		...splitAttributes(attributes),
		children: [{ id: `${id}-t`, text: "" }],
	};
}

/** One scene holding the elements, which is how the document always nests them. */
const scene = (children: ContentElement[], id = "scene-1"): Scene[] => [
	{ id, type: SCENE_TYPE, children },
];

describe("getLayoutKey", () => {
	it("returns the same key for identical element lists", () => {
		const a = [el("s1", { loops: "2" }), el("s2")];
		const b = [el("s1", { loops: "2" }), el("s2")];
		expect(keyOf(scene(a))).toBe(keyOf(scene(b)));
	});

	it("changes when elements are reordered", () => {
		const a = [el("s1"), el("s2")];
		const b = [el("s2"), el("s1")];
		expect(keyOf(scene(a))).not.toBe(keyOf(scene(b)));
	});

	it("changes when an element is added", () => {
		const a = [el("s1")];
		const b = [el("s1"), el("s2")];
		expect(keyOf(scene(a))).not.toBe(keyOf(scene(b)));
	});

	it("changes when loops changes on any element", () => {
		const a = [el("s1", { loops: "1" })];
		const b = [el("s1", { loops: "4" })];
		expect(keyOf(scene(a))).not.toBe(keyOf(scene(b)));
	});

	it("changes when volume changes on any element", () => {
		const a = [el("s1", { volume: "10" })];
		const b = [el("s1", { volume: "3" })];
		expect(keyOf(scene(a))).not.toBe(keyOf(scene(b)));
	});

	it("changes when an element moves to another scene", () => {
		const before: Scene[] = [
			{ id: "scene-1", type: SCENE_TYPE, children: [el("s1")] },
			{ id: "scene-2", type: SCENE_TYPE, children: [el("s2")] },
		];
		const after: Scene[] = [
			{ id: "scene-1", type: SCENE_TYPE, children: [el("s1"), el("s2")] },
			{ id: "scene-2", type: SCENE_TYPE, children: [] },
		];
		// The flattened order is identical; only the scene each one sits in moved.
		expect(keyOf(before)).not.toBe(keyOf(after));
	});

	it("is stable across unrelated attribute changes", () => {
		const a = [el("s1", { emotion: "happy" })];
		const b = [el("s1", { emotion: "sad" })];
		expect(keyOf(scene(a))).toBe(keyOf(scene(b)));
	});

	it("is stable across text edits (text is not in the element body)", () => {
		// text lives on children — layout key doesn't reach into it
		const a = [el("s1")];
		const b: ContentElement[] = [
			{
				id: "s1",
				type: "sound",
				children: [{ id: "s1-t", text: "rain" }],
			},
		];
		expect(keyOf(scene(a))).toBe(keyOf(scene(b)));
	});

	it("is stable when an element with no result comes or goes", () => {
		const a = [el("s1")];
		const b = [el("s1"), el("s2", { volume: "3" })];
		expect(keyOf(scene(a))).toBe(keyOf(scene(b), ["s2"]));
	});

	it("changes when a scene with no results is added, so later scenes renumber", () => {
		const before = scene([el("s1")], "scene-2");
		const after = [...scene([el("s0")], "scene-1"), ...before];
		expect(keyOf(before)).not.toBe(keyOf(after, ["s0"]));
	});

	it("changes when a foreground with no result is added, which the storyboard shows", () => {
		expect(keyOf(scene([el("s1")]))).not.toBe(
			keyOf(scene([el("i1", {}, "image"), el("s1")]), ["i1"]),
		);
	});
});
