import { describe, expect, it } from "vitest";
import { Editor } from "slate";
import {
	DEFAULT_DURATION,
	TOGGLE_OFF,
	type ContentElement,
	type Scene,
} from "@/lib/canvas/types";
import { ZERO_WIDTH_SPACE } from "../constants";
import {
	applyElementVersion,
	resetTrim,
	setTrimPoint,
	duplicateElement,
	findBlockById,
	findElementById,
	updateElementText,
	mergeAttrs,
	removeBlock,
} from "../editor-ops";
import {
	flatAttributes,
	getLoop,
	getVolume,
	splitAttributes,
} from "@/lib/canvas/element-attributes";
import { createCanvasElement } from "../create-canvas-element";
import { isAssetElement } from "../guards";
import { getContentElements } from "../scenes";
import { inputsFor } from "@/lib/generation/__tests__/_graph";
import { asset, makeEditor } from "./_assets";

/** Mirrors `createCanvasElement`: a caret marker leaf, then the body. */
function content(
	type: ContentElement["type"],
	id: string,
	text = "",
	attributes: Record<string, string> = {},
): ContentElement {
	return {
		id,
		type,
		...splitAttributes(attributes),
		children: [
			{ id: `${id}-m`, text: ZERO_WIDTH_SPACE },
			{ id: `${id}-t`, text },
		],
	};
}

function scene(children: ContentElement[], id = "s1"): Scene {
	return { id, type: "scene", children };
}

describe("findElementById", () => {
	it("finds a content element by id", () => {
		const editor = makeEditor([
			scene([content("speech", "n1"), content("image", "img1")]),
		]);

		const entry = findElementById(editor, "img1");
		expect(entry).not.toBeNull();
		expect((entry?.[0] as ContentElement).id).toBe("img1");
		expect(entry?.[1]).toEqual([0, 1]);
	});

	it("returns null for nonexistent id", () => {
		const editor = makeEditor([scene([content("speech", "n1")])]);
		expect(findElementById(editor, "nope")).toBeNull();
	});

	it("does not match scene elements", () => {
		const editor = makeEditor([scene([content("speech", "n1")], "s1")]);
		expect(findElementById(editor, "s1")).toBeNull();
	});
});

describe("writes by id", () => {
	it("land on the element wherever it is, asset or scene", () => {
		const voice = asset("asset_voice", { name: "Mia" });
		const editor = makeEditor([
			asset("asset_style"),
			voice,
			scene([content("speech", "n1"), content("image", "img1")]),
		]);

		mergeAttrs(editor, "img1", { format: "png" });
		mergeAttrs(editor, voice.id, { age: "child" });

		expect(
			findElementById(editor, "img1")?.[0].generationAttributes,
		).toMatchObject({ format: "png" });
		expect(findElementById(editor, voice.id)).toMatchObject([
			{ generationAttributes: { name: "Mia", age: "child" } },
			[1],
		]);
	});

	it("throw for an element that is not on the canvas, and change nothing", () => {
		const editor = makeEditor([scene([content("speech", "n1")])]);
		const before = JSON.stringify(editor.children);

		expect(() => mergeAttrs(editor, "gone", { style: "ink" })).toThrow(
			/"gone" is not on the canvas/,
		);
		expect(() => updateElementText(editor, "lost", "ink")).toThrow(
			/"lost" is not on the canvas/,
		);
		expect(JSON.stringify(editor.children)).toBe(before);
	});
});

describe("findBlockById", () => {
	it("finds a content element by id", () => {
		const editor = makeEditor([
			scene([content("speech", "n1"), content("image", "img1")]),
		]);
		expect(findBlockById(editor, "img1")?.[1]).toEqual([0, 1]);
	});

	it("finds a scene by id", () => {
		const editor = makeEditor([
			scene([content("speech", "n1")], "s1"),
			scene([content("image", "img1")], "s2"),
		]);
		expect(findBlockById(editor, "s2")?.[1]).toEqual([1]);
	});

	it("does not match text leaves", () => {
		const editor = makeEditor([scene([content("speech", "n1")])]);
		expect(findBlockById(editor, "n1-t")).toBeNull();
	});

	it("returns null for nonexistent id", () => {
		const editor = makeEditor([scene([content("speech", "n1")])]);
		expect(findBlockById(editor, "nope")).toBeNull();
	});
});

describe("removeBlock", () => {
	it.each([
		["a scene", "s1", ["img1"]],
		["a content element", "n1", ["n2", "img1"]],
	])("removes %s by id", (_, id, left) => {
		const editor = makeEditor([
			scene([content("speech", "n1"), content("speech", "n2")], "s1"),
			scene([content("image", "img1")], "s2"),
		]);
		removeBlock(editor, id);
		expect(getContentElements(editor.children).map((e) => e.id)).toEqual(left);
	});

	it("throws for an id not on the canvas", () => {
		const editor = makeEditor([scene([content("speech", "n1")])]);
		expect(() => removeBlock(editor, "nope")).toThrow();
	});
});

describe("updateElementText", () => {
	it("no-ops when text is identical", () => {
		const editor = makeEditor([scene([content("speech", "n1", "hello")])]);
		const before = JSON.stringify(editor.children);
		updateElementText(editor, "n1", "hello");
		expect(JSON.stringify(editor.children)).toBe(before);
	});

	it("appends diff when new text is a prefix extension", () => {
		const editor = makeEditor([scene([content("speech", "n1", "hel")])]);
		updateElementText(editor, "n1", "hello world");
		expect(Editor.string(editor, [0, 0])).toBe(
			`${ZERO_WIDTH_SPACE}hello world`,
		);
	});

	it("replaces full text when not a prefix extension", () => {
		const editor = makeEditor([scene([content("speech", "n1", "old text")])]);
		updateElementText(editor, "n1", "new text");
		expect(Editor.string(editor, [0, 0])).toBe(`${ZERO_WIDTH_SPACE}new text`);
	});

	it("no-ops when the caller re-sends text that carries the marker", () => {
		const editor = makeEditor([scene([content("speech", "n1", "hello")])]);
		const before = JSON.stringify(editor.children);
		updateElementText(editor, "n1", `${ZERO_WIDTH_SPACE}hello`);
		expect(JSON.stringify(editor.children)).toBe(before);
	});

	it("leaves the marker in place when the text is cleared", () => {
		const editor = makeEditor([scene([content("speech", "n1", "hello")])]);
		updateElementText(editor, "n1", "");
		expect(Editor.string(editor, [0, 0])).toBe(ZERO_WIDTH_SPACE);
	});

	it("restores the marker on an element that lost it", () => {
		const stripped: ContentElement = {
			id: "n1",
			type: "speech",
			children: [{ id: "n1-t", text: "hello" }],
		};
		const editor = makeEditor([scene([stripped])]);
		updateElementText(editor, "n1", "hello there");
		expect(Editor.string(editor, [0, 0])).toBe(
			`${ZERO_WIDTH_SPACE}hello there`,
		);
	});
});

describe("updateElementText on an asset", () => {
	// Assets are void on the canvas, which a plain text edit would skip.
	it("rewrites a void asset's text", () => {
		const style = asset("asset_style", { text: "ink wash" });
		const editor = makeEditor([style, scene([content("speech", "n1")])]);
		editor.isVoid = (element) => isAssetElement(element);

		updateElementText(editor, style.id, "oil paint");
		expect(Editor.string(editor, [0], { voids: true })).toBe(
			`${ZERO_WIDTH_SPACE}oil paint`,
		);

		updateElementText(editor, style.id, "oil paint, thick");
		expect(Editor.string(editor, [0], { voids: true })).toBe(
			`${ZERO_WIDTH_SPACE}oil paint, thick`,
		);
	});
});

describe("duplicateElement", () => {
	it("inserts the copy directly after the original", () => {
		const editor = makeEditor([
			scene([
				content("speech", "n1", "hello"),
				content("image", "img1", "a cat"),
			]),
		]);

		duplicateElement(editor, "n1");

		const children = (editor.children[0] as Scene).children;
		expect(children.map((c) => c.id)).toEqual(["n1", children[1].id, "img1"]);
		expect(Editor.string(editor, [0, 1])).toBe(Editor.string(editor, [0, 0]));
	});

	it("gives the copy and its leaves fresh ids, keeping the attributes", () => {
		const el = content("speech", "c1", "line", { name: "Lyra" });
		const editor = makeEditor([scene([el])]);

		const copyId = duplicateElement(editor, "c1");

		const copy = (editor.children[0] as Scene).children[1];
		expect(copy.id).toBe(copyId);
		expect(copy.id).not.toBe("c1");
		expect(flatAttributes(copy)).toEqual({ name: "Lyra" });
		expect(copy.children.map((leaf) => leaf.id)).not.toContain("c1-t");
		expect(new Set(copy.children.map((leaf) => leaf.id)).size).toBe(2);
	});
});

describe("mergeAttrs", () => {
	it("merges new attrs into existing", () => {
		const el = content("speech", "n1", "", { name: "Lyra" });
		const editor = makeEditor([scene([el])]);

		mergeAttrs(editor, "n1", { emotion: "excited" });

		const node = editor.children[0] as Scene;
		expect(flatAttributes(node.children[0])).toMatchObject({
			name: "Lyra",
			emotion: "excited",
		});
	});

	it("removes attrs set to null", () => {
		const el = content("speech", "n1", "", { name: "Lyra", trimStart: "2" });
		const editor = makeEditor([scene([el])]);

		mergeAttrs(editor, "n1", { trimStart: null });

		const node = editor.children[0] as Scene;
		expect(flatAttributes(node.children[0])).not.toHaveProperty("trimStart");
	});

	it("resets a value the new model doesn't offer to its default", () => {
		const video = createCanvasElement("video", {
			id: "v1",
			attrs: { provider: "runware", model: "Seedance 2.5", duration: "30" },
		});
		const editor = makeEditor([scene([video])]);

		mergeAttrs(editor, "v1", { model: "Seedance 2 Fast" });

		const [node] = (editor.children[0] as Scene).children;
		expect(node.generationAttributes).toMatchObject({
			model: "Seedance 2 Fast",
			duration: DEFAULT_DURATION,
		});
	});

	it("plays a dropped attribute at its default, as a fresh element does", () => {
		const sound = createCanvasElement("sound", { id: "s1", text: "rain" });
		const video = createCanvasElement("video", { id: "v1", text: "a fox" });
		const editor = makeEditor([scene([sound, video])]);

		mergeAttrs(editor, "s1", { volume: "2" });
		mergeAttrs(editor, "s1", { volume: null });
		mergeAttrs(editor, "v1", { loop: TOGGLE_OFF });
		mergeAttrs(editor, "v1", { loop: null });

		const [dropped, unlooped] = (editor.children[0] as Scene).children;
		expect(getVolume(dropped)).toBe(getVolume(sound));
		expect(getLoop(unlooped)).toBe(getLoop(video));
	});

	it("handles an element with no attributes yet", () => {
		const el = content("speech", "n1");
		const editor = makeEditor([scene([el])]);

		mergeAttrs(editor, "n1", { emotion: "calm" });

		const node = editor.children[0] as Scene;
		expect(flatAttributes(node.children[0])).toMatchObject({ emotion: "calm" });
	});
});

describe("applyElementVersion", () => {
	it("restores the prompt and attributes the version was generated from", () => {
		const el = content("image", "n1", "a fox", { style: "ink", mood: "dark" });
		const editor = makeEditor([scene([el])]);

		applyElementVersion(editor, "n1", {
			inputs: inputsFor("a wolf", { style: "oil" }),
		});

		expect(Editor.string(editor, [0, 0])).toBe(`${ZERO_WIDTH_SPACE}a wolf`);
		const node = (editor.children[0] as Scene).children[0];
		expect(node.generationAttributes).toEqual({ style: "oil" });
	});

	it("leaves the element's layout attributes untouched", () => {
		const el = content("image", "n1", "", { style: "ink", motion: "pan" });
		const editor = makeEditor([scene([el])]);

		applyElementVersion(editor, "n1", {
			inputs: { prompt: "", attributes: { style: "oil" } },
		});

		const node = editor.children[0] as Scene;
		expect(node.children[0].layoutAttributes).toEqual({ motion: "pan" });
	});

	it("stringifies numeric values", () => {
		const el = content("image", "n1");
		const editor = makeEditor([scene([el])]);

		applyElementVersion(editor, "n1", {
			inputs: { prompt: "", attributes: { seed: 7 } },
		});

		const node = editor.children[0] as Scene;
		expect(node.children[0].generationAttributes).toEqual({ seed: "7" });
	});
});

describe("resetTrim", () => {
	it("drops the trim and keeps the rest of the layout", () => {
		const el = content("video", "v1", "a fox", {
			trimStart: "1",
			trimEnd: "4",
			volume: "5",
		});
		const editor = makeEditor([scene([el])]);

		resetTrim(editor, "v1");

		const node = (editor.children[0] as Scene).children[0];
		expect(node.layoutAttributes).toEqual({ volume: "5" });
	});

	it("drops only the edges it is given", () => {
		const el = content("video", "v1", "a fox", {
			trimStart: "1",
			trimEnd: "4",
		});
		const editor = makeEditor([scene([el])]);

		resetTrim(editor, "v1", ["end"]);

		const node = (editor.children[0] as Scene).children[0];
		expect(node.layoutAttributes).toEqual({ trimStart: "1" });
	});

	it("leaves the document untouched when there is no trim", () => {
		const editor = makeEditor([scene([content("video", "v1", "a fox")])]);
		const before = editor.children;

		resetTrim(editor, "v1");
		resetTrim(editor, "v1", ["start"]);

		expect(editor.children).toBe(before);
	});
});

describe("setTrimPoint", () => {
	it("stores one edge to the hundredth, leaving the other as it was", () => {
		const el = content("video", "v1", "a fox", { trimEnd: "4" });
		const editor = makeEditor([scene([el])]);

		setTrimPoint(editor, "v1", "start", 1.236);

		const node = (editor.children[0] as Scene).children[0];
		expect(node.layoutAttributes).toMatchObject({
			trimStart: "1.24",
			trimEnd: "4",
		});
	});
});
