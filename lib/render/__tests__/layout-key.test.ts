import { describe, expect, it } from "vitest";
import { getLayoutKey } from "../layout-key";
import { element } from "@/lib/canvas/__tests__/_assets";
import { scene } from "@/lib/canvas/__tests__/_fixtures";

const el = (id: string, attributes?: Record<string, string>) =>
	element(id, "sound", "", attributes);

describe("getLayoutKey", () => {
	it("changes when elements are reordered", () => {
		const a = [el("s1"), el("s2")];
		const b = [el("s2"), el("s1")];
		expect(getLayoutKey([scene(a)])).not.toBe(getLayoutKey([scene(b)]));
	});

	it("changes when an element is added", () => {
		const a = [el("s1")];
		const b = [el("s1"), el("s2")];
		expect(getLayoutKey([scene(a)])).not.toBe(getLayoutKey([scene(b)]));
	});

	it("changes when loops changes on any element", () => {
		const a = [el("s1", { loops: "1" })];
		const b = [el("s1", { loops: "4" })];
		expect(getLayoutKey([scene(a)])).not.toBe(getLayoutKey([scene(b)]));
	});

	it("changes when an element moves to another scene", () => {
		const before = [scene([el("s1")], "scene-1"), scene([el("s2")], "scene-2")];
		const after = [
			scene([el("s1"), el("s2")], "scene-1"),
			scene([], "scene-2"),
		];
		// The flattened order is identical; only the scene each one sits in moved.
		expect(getLayoutKey(before)).not.toBe(getLayoutKey(after));
	});

	it("is stable across unrelated attribute changes", () => {
		const a = [el("s1", { emotion: "happy" })];
		const b = [el("s1", { emotion: "sad" })];
		expect(getLayoutKey([scene(a)])).toBe(getLayoutKey([scene(b)]));
	});

	it("is stable across text edits (text is not in the element body)", () => {
		const a = [el("s1")];
		const b = [element("s1", "sound", "rain")];
		expect(getLayoutKey([scene(a)])).toBe(getLayoutKey([scene(b)]));
	});
});
