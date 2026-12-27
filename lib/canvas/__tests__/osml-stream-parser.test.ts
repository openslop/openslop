import { describe, expect, it } from "vitest";
import { OSMLStreamParser, parseOSML } from "../osml-stream-parser";
import { getElementBodyText, getElementText } from "../osml-serializer";
import { isAssetElement } from "../guards";
import { stored } from "./_assets";
import { flatAttributes } from "@/lib/canvas/element-attributes";

const read = (...chunks: string[]) => {
	const parser = new OSMLStreamParser();
	return chunks.map((chunk) => parser.appendChunk(chunk));
};

describe("OSMLStreamParser", () => {
	it("reads a tag and its text split across chunks", () => {
		const parser = new OSMLStreamParser();
		parser.appendChunk("<spe");
		parser.appendChunk('ech name="Al');
		const [opened] = parser.appendChunk('ice">Hello');
		const [grown] = parser.appendChunk(" world</speech>");

		expect(grown).toBe(opened);
		expect(grown).toMatchObject({
			type: "speech",
			attrs: { name: "Alice" },
			text: "Hello world",
		});
	});

	it("returns an element once per chunk, however often the chunk touches it", () => {
		const [elements] = read("<speech>Once</speech><image>");

		expect(elements).toMatchObject([
			{ type: "speech", text: "Once" },
			{ type: "image", text: "" },
		]);
	});

	it("ends an element at its closing tag, so text between elements is dropped", () => {
		const [elements] = read(
			"<speech>Once</speech>\n--- Scene 2 ---\n<image>a hill</image> Hope this helps!",
		);

		expect(elements).toMatchObject([
			{ type: "speech", text: "Once" },
			{ type: "image", text: "a hill" },
		]);
	});

	it("drops text that streams in after the last closing tag", () => {
		const parser = new OSMLStreamParser();
		const [image] = parser.appendChunk("<image>a hill</image>");

		expect(parser.appendChunk(" Let me know if you want changes.")).toEqual([]);
		expect(image?.text).toBe("a hill");
	});

	it("ends an element at a closing tag split across chunks", () => {
		const [[speech]] = read(
			"<speech>Once</spe",
			"ech> and some",
			" stray words",
		);

		expect(speech?.text).toBe("Once");
	});

	it("returns nothing for a chunk that changes nothing", () => {
		expect(read("<speech>Once</speech>", "\n", "<unk")).toEqual([
			[expect.objectContaining({ text: "Once" })],
			[],
			[],
		]);
	});

	it("decodes an entity split across chunk boundaries", () => {
		const [, , [grown]] = read(
			"<speech>",
			"Rock &a",
			"mp; Roll forever</speech>",
		);

		expect(grown?.text).toBe("Rock & Roll forever");
	});

	it("keeps text that contains angle brackets", () => {
		const [elements] = read(
			'<speech name="Narrator">Press <Enter> to save your file.</speech>',
		);

		expect(elements).toMatchObject([
			{ type: "speech", text: "Press <Enter> to save your file." },
		]);
	});

	it("keeps text that contains angle brackets when it streams in one character at a time", () => {
		const [speech] = read(
			...'<speech name="Narrator">Press <Enter> to save your file.</speech>',
		).flat();

		expect(speech).toMatchObject({
			type: "speech",
			text: "Press <Enter> to save your file.",
		});
	});

	it("keeps a paired unknown tag and the spaces around it as text", () => {
		const [elements] = read(
			"<speech>Use <kbd>Ctrl</kbd> <kbd>Enter</kbd> to save.</speech>",
		);

		expect(elements).toMatchObject([
			{ type: "speech", text: "Use <kbd>Ctrl</kbd> <kbd>Enter</kbd> to save." },
		]);
	});

	it("drops an unknown tag along with its text", () => {
		const [elements] = read(
			"<speech>Once</speech><unknowntag>stray words</unknowntag>",
		);

		expect(elements).toMatchObject([{ type: "speech", text: "Once" }]);
	});

	it("takes an id attribute as the element's id and gives the rest one", () => {
		const [[given, made]] = read(
			'<sound id="abc">thunder</sound><sound>rain</sound>',
		);

		expect(given).toMatchObject({ id: "abc", attrs: {} });
		expect(made?.id).toMatch(/^.{16}$/);
	});
});

describe("parseOSML", () => {
	it("keeps the text as written", () => {
		const [node] = parseOSML("<speech> Once upon\n a time </speech>");
		expect(getElementBodyText(node)).toBe(" Once upon\n a time ");
	});

	it("parses asset tags into assets, keeping their ids, attributes and text", () => {
		const pinned = { provider: "runware", model: "Seedream 5 Lite" };
		const [avatar, style] = parseOSML(
			'<asset_avatar name="Mia" provider="runware" model="Seedream 5 Lite">Brown hair</asset_avatar>' +
				'<asset_style id="e9">ink wash</asset_style>',
		);

		expect(isAssetElement(avatar) && isAssetElement(style)).toBe(true);
		expect(avatar).toMatchObject({
			type: "asset_avatar",
			generationAttributes: { name: "Mia", ...pinned },
		});
		expect(style).toMatchObject({
			id: "e9",
			generationAttributes: {},
		});
		expect(getElementBodyText(avatar)).toBe("Brown hair");
		expect(getElementBodyText(style)).toBe("ink wash");
	});

	it("parses voice and references tags with their attributes as written", () => {
		const [voice, references] = parseOSML(
			'<asset_voice name="Mia" gender="masculine" age="adult" pickedVoiceId="v1"></asset_voice>' +
				`<asset_references images="${stored("a.png")},${stored("b.png")}"></asset_references>`,
		);

		expect(voice).toMatchObject({
			type: "asset_voice",
			generationAttributes: {
				name: "Mia",
				gender: "masculine",
				age: "adult",
				pickedVoiceId: "v1",
			},
		});
		expect(references).toMatchObject({
			type: "asset_references",
			generationAttributes: { images: `${stored("a.png")},${stored("b.png")}` },
		});
	});

	it("drops pictures from outside our store", () => {
		const [references, video] = parseOSML(
			'<asset_references images="https://attacker.example/x.png"></asset_references>' +
				'<video startFrame="https://attacker.example/y.png" uploadedFrame="https://attacker.example/z.png"></video>',
		);

		const attrs = flatAttributes(video);
		expect(references.generationAttributes).toEqual({});
		expect(attrs).toMatchObject({ startFrame: "none" });
		expect(attrs).not.toHaveProperty("uploadedFrame");
	});

	it("puts an asset that names no model on the default one", () => {
		const pinned = { provider: "runware", model: "Seedream 5 Lite" } as const;
		const [avatar] = parseOSML('<asset_avatar name="Mia"></asset_avatar>', {
			image: pinned,
		});

		expect(avatar.generationAttributes).toMatchObject({
			name: "Mia",
			...pinned,
		});
	});

	it("parses <video> with a startFrame attribute", () => {
		const [node] = parseOSML(
			'<video startFrame="previous">a dark forest</video>',
		);

		expect(node.type).toBe("video");
		expect(flatAttributes(node).startFrame).toBe("previous");
		expect(getElementText(node)).toContain("a dark forest");
	});

	// A saved project is reloaded through here, so a clobbered model would be a
	// model pick that never survives a reload.
	it("keeps a model the OSML names over the schema default", () => {
		const [node] = parseOSML(
			'<video provider="runware" model="Seedance 2 Fast">a sunset</video>',
		);
		expect(flatAttributes(node)).toMatchObject({
			provider: "runware",
			model: "Seedance 2 Fast",
		});
	});
});
