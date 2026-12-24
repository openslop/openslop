import { describe, expect, it } from "vitest";
import {
	asset,
	element,
	elements,
	labels,
	makeEditor,
} from "@/lib/canvas/__tests__/_assets";
import { assetText, findAsset } from "@/lib/canvas/assets";
import { flatAttributes } from "@/lib/canvas/element-attributes";
import { isContentElement } from "@/lib/canvas/guards";
import { SCENE_TYPE } from "@/lib/canvas/types";
import { createScriptSink, createScriptWriter } from "../script-writer";

describe("createScriptWriter", () => {
	it("hands on each element once its close tag lands, with it already in the document", () => {
		const editor = makeEditor();
		const seen: [id: string, written: string[][]][] = [];
		const write = createScriptWriter(editor, (id) =>
			seen.push([id, elements(editor)]),
		);

		write("<speech>Once upon");
		expect(seen).toEqual([]);

		write(" a time</speech><image>A ");
		write("forest</image><speech></speech>");

		const speech = ["speech", "Once upon a time"];
		const [first, second] = labels(editor.children);
		expect(seen).toEqual([
			[first, [speech]],
			[second, [speech, ["image", "A forest"]]],
		]);
	});

	it("hands on no asset the script brings", () => {
		const seen: string[] = [];

		createScriptWriter(makeEditor(), (id) => seen.push(id))(
			'<asset_avatar name="Ayla">A tall hunter</asset_avatar>',
		);

		expect(seen).toEqual([]);
	});

	it("grows an element in the document as its text arrives", () => {
		const editor = makeEditor();
		const write = createScriptWriter(editor);

		write("<speech>");
		write("Once upon");
		expect(elements(editor)).toEqual([["speech", "Once upon"]]);

		write(" a time, far away");
		expect(elements(editor)).toEqual([
			["speech", "Once upon a time, far away"],
		]);
	});

	it("replaces the old script even when the first element reuses an old id", () => {
		const editor = makeEditor([
			{
				id: "s1",
				type: SCENE_TYPE,
				children: [
					element("old1", "speech", "Old"),
					element("old2", "speech", "Older"),
				],
			},
		]);

		createScriptWriter(editor)(
			'<speech id="old1">A</speech>\n<speech>B</speech>\n',
		);

		expect(elements(editor)).toEqual([
			["speech", "A"],
			["speech", "B"],
		]);
	});

	it("starts a streamed element on the editor's default model", () => {
		const pinned = { provider: "runware", model: "Seedream 5 Lite" } as const;
		const editor = makeEditor([], { image: pinned });

		createScriptWriter(editor)("<image>A forest</image>\n");

		expect(
			editor.children.filter(isContentElement).map(flatAttributes),
		).toMatchObject([pinned]);
	});

	it("writes later text through the editor, never into the node it inserted", () => {
		const editor = makeEditor();
		const write = createScriptWriter(editor);
		write("<speech>");
		write("Once upon");
		const inserted = editor.children[0];

		write(" a time, far away");

		expect(editor.children[0]).not.toBe(inserted);
		expect(inserted).toMatchObject({
			children: [{}, { text: "Once upon" }],
		});
	});

	it("holds an element back until it has text", () => {
		const editor = makeEditor();
		const write = createScriptWriter(editor);

		write("<image>a wolf</image>\n<speech>");
		expect(elements(editor)).toEqual([["image", "a wolf"]]);

		write("The wolf howled at the moon");
		expect(elements(editor)).toEqual([
			["image", "a wolf"],
			["speech", "The wolf howled at the moon"],
		]);
	});

	it("writes every element of a chunk, however many it carries", () => {
		const editor = makeEditor();
		const lines = ["one", "two", "three", "four", "five"];

		createScriptWriter(editor)(
			lines.map((line) => `<speech>${line}</speech>`).join("\n"),
		);

		expect(elements(editor)).toEqual(lines.map((line) => ["speech", line]));
	});

	it("writes the assets the script brings, a voice needing no text", () => {
		const editor = makeEditor();
		const write = createScriptWriter(editor);

		write('<asset_avatar name="Ayla">A tall hunter');
		write(" in furs</asset_avatar>\n");
		write('<asset_voice name="Ayla" pitch="low"></asset_voice>\n');

		expect(labels(editor.children)).toEqual([
			"asset_avatar:Ayla",
			"asset_voice:Ayla",
		]);
		expect(assetText(editor.children, "asset_avatar", "Ayla")).toBe(
			"A tall hunter in furs",
		);
		expect(
			findAsset(editor.children, "asset_voice", "Ayla")?.generationAttributes,
		).toMatchObject({ pitch: "low" });
	});

	it("keeps an asset already on the canvas over one the script brings", () => {
		const ayla = asset("asset_avatar", {
			name: "Ayla",
			text: "A girl in blue",
		});
		const style = asset("asset_style", { text: "noir" });
		const editor = makeEditor([style, ayla]);
		const write = createScriptWriter(editor);

		write("<asset_style>water");
		write("color</asset_style>\n");
		write(`<asset_avatar id="${ayla.id}" name="Ayla">A tall hunter`);
		write(" in furs</asset_avatar>\n");

		expect(editor.children).toEqual([style, ayla]);
	});

	it("writes the first of two assets with one type and name", () => {
		const editor = makeEditor();
		const write = createScriptWriter(editor);

		write("<asset_style>noir</asset_style>\n");
		write("<asset_style>water");
		write("color</asset_style>\n");

		expect(labels(editor.children)).toEqual(["asset_style"]);
		expect(assetText(editor.children, "asset_style")).toBe("noir");
	});

	it("leaves off an asset the canvas could not name, and the user's media drafts", () => {
		const cottage = asset("asset_location", { name: "Cottage" });
		const editor = makeEditor([cottage]);

		createScriptWriter(editor)(
			`<asset_avatar>Nobody</asset_avatar>
			<asset_avatar name="Cottage">A house</asset_avatar>
			<asset_media_image>A draft</asset_media_image>`,
		);

		expect(editor.children).toEqual([cottage]);
	});
});

describe("createScriptSink", () => {
	it("lands every chunk on the canvas once flushed", () => {
		const editor = makeEditor();
		const sink = createScriptSink(editor);

		sink.write("<speech>Once ");
		sink.write("upon a time</speech>\n<speech>The end</speech>");
		sink.flush();

		expect(elements(editor)).toEqual([
			["speech", "Once upon a time"],
			["speech", "The end"],
		]);
	});

	it("shows what has arrived while the stream is still open", async () => {
		const editor = makeEditor();
		const sink = createScriptSink(editor);

		sink.write("<speech>Once upon a time</speech>");

		await expect
			.poll(() => elements(editor))
			.toEqual([["speech", "Once upon a time"]]);
	});

	it("throws a write that failed when the stream ends", () => {
		const editor = makeEditor();
		editor.defaultModels = () => {
			throw new Error("no models");
		};
		const sink = createScriptSink(editor);

		sink.write("<image>A forest</image>");

		expect(() => sink.flush()).toThrow("no models");
	});
});
