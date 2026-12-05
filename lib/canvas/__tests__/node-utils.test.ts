import { describe, expect, it } from "vitest";
import { Element } from "slate";
import type { ContentElement } from "../types";
import { assignIdRecursively, stripIds } from "../node-utils";
import {
	flatAttributes,
	splitAttributes,
} from "@/lib/canvas/element-attributes";

describe("assignIdRecursively", () => {
	it("preserves an existing ID", () => {
		const node = {
			id: "existing-id",
			type: "speech" as const,
			children: [{ text: "hi", id: "t1" }],
		} as Element;

		assignIdRecursively(node);
		expect(node.id).toBe("existing-id");
	});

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

	it("skips text nodes", () => {
		const textNode = { text: "hello", id: "t1" };
		assignIdRecursively(textNode);
		expect(textNode.id).toBe("t1");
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

	it("clones text node children preserving their properties", () => {
		const node = {
			id: "parent",
			type: "speech" as const,
			children: [{ text: "hi", id: "t1" }],
		} as Element;

		const stripped = stripIds(node) as Element;
		const textChild = stripped.children[0] as Record<string, unknown>;
		expect(textChild.text).toBe("hi");
		expect(textChild.id).toBe("t1");
	});

	it("preserves other properties", () => {
		const node = {
			id: "abc",
			type: "image" as const,
			...splitAttributes({ src: "url" }),
			children: [{ text: "", id: "t1" }],
		} as Element;

		const stripped = stripIds(node) as ContentElement;
		expect(stripped.type).toBe("image");
		expect(flatAttributes(stripped)).toEqual({ src: "url" });
	});

	it("returns a shallow clone for text nodes", () => {
		const textNode = { text: "hello", id: "t1" };
		const result = stripIds(textNode);
		expect(result).toEqual(textNode);
		expect(result).not.toBe(textNode);
	});
});
