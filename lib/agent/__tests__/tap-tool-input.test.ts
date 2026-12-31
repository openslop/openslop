import { describe, expect, it, vi } from "vitest";
import type { UIMessageChunk } from "ai";
import {
	convertArrayToReadableStream,
	convertReadableStreamToArray,
} from "ai/test";
import { tapToolInputText } from "../tap-tool-input";

const FIELDS = new Map([["write_script", "osml"]]);

/** What each tapped call wrote, and the chunks that came out. */
const run = async (chunks: UIMessageChunk[]) => {
	const calls: string[][] = [];
	const passed = await convertReadableStreamToArray(
		convertArrayToReadableStream(chunks).pipeThrough(
			tapToolInputText(FIELDS, () => {
				const writes: string[] = [];
				calls.push(writes);
				return (text) => void writes.push(text);
			}),
		),
	);
	return { written: calls.map((writes) => writes.join("")), passed };
};

/** A tapped stream still open, and what it passes on once read to its end. */
const openStream = (write: (text: string) => void) => {
	const { readable, writable } = tapToolInputText(FIELDS, () => write);
	const writer = writable.getWriter();
	return {
		// A failed write rejects these too; `passed` is what reports it.
		send: (...chunks: UIMessageChunk[]) =>
			chunks.forEach((chunk) => void writer.write(chunk).catch(() => {})),
		passed: convertReadableStreamToArray(readable),
	};
};

const start = (toolCallId: string, toolName = "write_script") =>
	({ type: "tool-input-start", toolCallId, toolName }) as const;

const delta = (toolCallId: string, inputTextDelta: string) =>
	({ type: "tool-input-delta", toolCallId, inputTextDelta }) as const;

const available = (
	toolCallId: string,
	osml: string,
	toolName = "write_script",
) =>
	({
		type: "tool-input-available",
		toolCallId,
		toolName,
		input: { osml },
	}) as const;

describe("tapToolInputText", () => {
	it("writes the field unescaped and passes every chunk on", async () => {
		const chunks = [
			start("w"),
			delta("w", '{"os'),
			delta("w", 'ml":"<speech>Hi'),
			delta("w", '\\n\\"there\\"'),
			delta("w", '</speech>"}'),
			available("w", '<speech>Hi\n"there"</speech>'),
		];

		const { written, passed } = await run(chunks);

		expect(written).toEqual(['<speech>Hi\n"there"</speech>']);
		expect(passed).toEqual(chunks);
	});

	it("writes what has arrived while the call is still streaming, tokens that arrive together at once", async () => {
		const write = vi.fn();
		const { send } = openStream(write);

		send(start("w"), delta("w", '{"osml":"Once '), delta("w", "upon"));
		await vi.waitFor(() => expect(write).toHaveBeenCalled());
		send(delta("w", " a time"));
		await vi.waitFor(() => expect(write).toHaveBeenCalledTimes(2));

		expect(write.mock.calls).toEqual([["Once upon"], [" a time"]]);
	});

	it("never writes a half-arrived escape", async () => {
		const write = vi.fn();
		const { send } = openStream(write);

		send(start("w"), delta("w", '{"osml":"a\\'));
		await vi.waitFor(() => expect(write).toHaveBeenCalled());
		send(delta("w", 'nb"}'));
		await vi.waitFor(() => expect(write).toHaveBeenCalledTimes(2));

		expect(write.mock.calls).toEqual([["a"], ["\nb"]]);
	});

	it("writes a call that arrives unstreamed whole", async () => {
		const { written } = await run([available("w", "<speech>Hi</speech>")]);

		expect(written).toEqual(["<speech>Hi</speech>"]);
	});

	it("leaves other tools' calls alone", async () => {
		const { written } = await run([
			start("e", "edit_script"),
			delta("e", '{"osml":"<speech>no</speech>"}'),
			available("e", "<speech>no</speech>", "edit_script"),
		]);

		expect(written).toEqual([]);
	});

	it.each([
		["while the call streams", delta("w", '{"osml":"Hi')],
		["once the call is whole", available("w", "Hi")],
	])("fails the stream when a write fails %s", async (_when, chunk) => {
		const { send, passed } = openStream(() => {
			throw new Error("no models");
		});

		send(start("w"), chunk);

		await expect(passed).rejects.toThrow("no models");
	});
});
