import { describe, expect, it } from "vitest";
import { Element } from "slate";
import { assignIdRecursively, stripIds } from "../node-utils";

describe("assignIdRecursively", () => {
	it("gives an element without an id, and each element inside it, an id of its own", () => {
		const child = {
			type: "speech" as const,
			children: [{ text: "inner", id: "t1" }],
		} as Element;
		const parent = {
			type: "speech" as const,
			children: [child],
		} as unknown as Element;

		assignIdRecursively(parent);

		expect(parent.id).toBeTruthy();
		expect(child.id).toBeTruthy();
		expect(child.id).not.toBe(parent.id);
	});
});

describe("stripIds", () => {
	it("recurses into element children", () => {
		const child = {
			id: "child-el",
			type: "speech" as const,
			children: [{ text: "inner", id: "t1" }],
		} as Element;
		const node = {
			id: "parent",
			type: "speech" as const,
			children: [child],
		} as unknown as Element;

		const stripped = stripIds(node) as Element;
		expect(stripped.id).toBeUndefined();
		expect((stripped.children[0] as unknown as Element).id).toBeUndefined();
	});
});
