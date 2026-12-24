import { convertToModelMessages } from "ai";
import { describe, expect, it } from "vitest";
import {
	hasPendingToolCall,
	parseSentMessages,
	parseSloppyMessages,
	settleUnansweredCalls,
	toolCallsMade,
	unsentMessages,
	upsertMessage,
	pruneTranscript,
} from "../messages";
import { DRAFTING_TOOLS, SLOPPY_TOOLS } from "../tools/registry";
import type { SloppyMessage } from "../types";

const asked: SloppyMessage = {
	id: "m1",
	role: "user",
	parts: [{ type: "text", text: "make it shorter" }],
};

const turn = (
	state: "input-streaming" | "input-available" | "output-available",
	parts = 1,
): SloppyMessage => ({
	id: "m2",
	role: "assistant",
	metadata: { startedAt: 1000, endedAt: 4000 },
	parts: Array.from({ length: parts }, (_part, index) => ({
		type: "tool-read_script",
		toolCallId: `call-${index}`,
		input: {},
		...(state === "output-available"
			? { state, output: "the script" }
			: { state }),
	})),
});

describe("upsertMessage", () => {
	it("appends a message the transcript has not seen", () => {
		expect(upsertMessage([asked], turn("input-available"))).toEqual([
			asked,
			turn("input-available"),
		]);
	});

	it("replaces the message a later step grew, rather than storing it twice", () => {
		const grown = turn("output-available");
		const messages = upsertMessage([asked, turn("input-available")], grown);

		expect(messages).toEqual([asked, grown]);
	});
});

describe("unsentMessages", () => {
	const added: SloppyMessage = { ...asked, id: "m3" };

	it("sends only the message when it opens a turn", () => {
		const replied: SloppyMessage = {
			id: "m2",
			role: "assistant",
			parts: [{ type: "text", text: "done boss" }],
		};

		expect(unsentMessages([asked, replied, added])).toEqual([added]);
	});

	it("sends the step's answered calls along with a message added on top of them", () => {
		const answered = turn("output-available");

		expect(unsentMessages([asked, answered, added])).toEqual([answered, added]);
	});

	it("sends the answered step alone when nothing was added", () => {
		const answered = turn("output-available");

		expect(unsentMessages([asked, answered])).toEqual([answered]);
	});
});

describe("toolCallsMade", () => {
	it("counts what the turn has spent of its budget", () => {
		expect(toolCallsMade([asked, turn("output-available", 3)])).toBe(3);
	});

	it("counts only the calls of the turn in flight, not earlier turns' or its replies", () => {
		const reply = turn("output-available", 2);
		const inFlight: SloppyMessage = {
			...reply,
			id: "m4",
			parts: [{ type: "text", text: "on it boss" }, ...reply.parts],
		};

		expect(
			toolCallsMade([asked, turn("output-available", 3), asked, inFlight]),
		).toBe(2);
	});
});

describe("hasPendingToolCall", () => {
	it("sees a call the editor has been handed and not answered", () => {
		expect(hasPendingToolCall([asked, turn("input-available")])).toBe(true);
	});

	it("sees a script still streaming onto the canvas, not other streaming calls", () => {
		const streaming = (type: "tool-write_script" | "tool-read_script") => ({
			...turn("input-streaming"),
			parts: [
				{ type, toolCallId: "call-0", state: "input-streaming" as const },
			],
		});

		expect(hasPendingToolCall([asked, streaming("tool-write_script")])).toBe(
			true,
		);
		expect(hasPendingToolCall([asked, streaming("tool-read_script")])).toBe(
			false,
		);
	});

	it("sees none once the editor has answered", () => {
		expect(hasPendingToolCall([asked, turn("output-available")])).toBe(false);
	});

	it("sees only the tools it is asked about", () => {
		const pending = [asked, turn("input-available")];
		expect(hasPendingToolCall(pending, DRAFTING_TOOLS)).toBe(false);
		expect(hasPendingToolCall(pending, new Set(["read_script"]))).toBe(true);
	});
});

describe("settleUnansweredCalls", () => {
	it("settles a call the editor never answered, so nothing waits on it", () => {
		const settled = settleUnansweredCalls([asked, turn("input-available")]);

		expect(settled).toEqual([
			asked,
			{
				...turn("input-available"),
				parts: [
					{
						type: "tool-read_script",
						toolCallId: "call-0",
						input: {},
						state: "output-error",
						errorText: "Stopped before the editor ran it",
					},
				],
			},
		]);
		expect(hasPendingToolCall(settled)).toBe(false);
	});

	it("settles a call with the given reason when the user stops the turn", () => {
		const settled = settleUnansweredCalls(
			[asked, turn("input-available")],
			"Stopped by you before the editor finished it",
		);

		expect(settled.at(-1)?.parts).toEqual([
			{
				type: "tool-read_script",
				toolCallId: "call-0",
				input: {},
				state: "output-error",
				errorText: "Stopped by you before the editor finished it",
			},
		]);
		expect(hasPendingToolCall(settled)).toBe(false);
	});

	it("drops a script cut off mid-stream, so a stopped or failed turn frees the composer", () => {
		const streaming: SloppyMessage = {
			...turn("input-streaming"),
			parts: [
				{
					type: "tool-write_script",
					toolCallId: "call-0",
					state: "input-streaming",
					input: undefined,
				},
			],
		};

		const settled = settleUnansweredCalls([asked, streaming]);

		expect(settled.at(-1)?.parts).toEqual([]);
		expect(hasPendingToolCall(settled)).toBe(false);
	});

	it("leaves answered calls and what the user said alone", () => {
		const transcript = [asked, turn("output-available")];

		expect(settleUnansweredCalls(transcript)).toEqual(transcript);
	});
});

describe("pruneTranscript", () => {
	const read = (toolCallId: string, output: string) =>
		({
			type: "tool-read_script",
			toolCallId,
			state: "output-available",
			input: {},
			output,
		}) as const;

	const look: SloppyMessage["parts"][number] = {
		type: "tool-view_result",
		toolCallId: "v1",
		state: "output-available",
		input: { id: "img1" },
		output: {
			durationSec: 0,
			images: [{ url: "https://cdn.test/cat.png" }],
			words: [],
		},
	};

	const edit: SloppyMessage["parts"][number] = {
		type: "tool-edit_script",
		toolCallId: "e1",
		state: "output-available",
		input: { ops: [{ op: "remove", id: "n1" }] },
		output: "Applied 1 operation.",
	};

	const say = (text: string) => ({ type: "text", text }) as const;
	const step = { type: "step-start" } as const;

	const thought = (text: string) =>
		({
			type: "reasoning",
			text,
			providerMetadata: { anthropic: { signature: `sig-${text}` } },
		}) as const;

	const turnWith = (id: string, ...parts: SloppyMessage["parts"]) =>
		({ id, role: "assistant", parts }) as SloppyMessage;

	const modelView = async (messages: SloppyMessage[]) =>
		pruneTranscript(
			await convertToModelMessages(messages, { tools: SLOPPY_TOOLS }),
		);

	const cleared = {
		type: "text",
		value: "[Old tool result content cleared]",
	};

	const finished = turnWith(
		"m2",
		thought("first"),
		say("ok boss reading the script"),
		read("a", "the script as it was"),
		step,
		say("on it boss, making him taller"),
		edit,
		step,
		say("done boss"),
	);

	it("keeps the announcement and the call it announced together", async () => {
		const [user, announced, result] = await modelView([asked, finished, asked]);

		expect(user).toEqual({
			role: "user",
			content: [{ type: "text", text: "make it shorter" }],
		});
		expect(announced).toEqual({
			role: "assistant",
			content: [
				{ type: "text", text: "ok boss reading the script" },
				expect.objectContaining({ type: "tool-call", toolName: "read_script" }),
			],
		});
		expect(result).toMatchObject({
			role: "tool",
			content: [
				{
					type: "tool-result",
					toolName: "read_script",
					output: { type: "text", value: "the script as it was" },
				},
			],
		});
	});

	it("clears every finished read of the script but the latest", async () => {
		const reread = turnWith(
			"m4",
			read("b", "the script as it stands"),
			step,
			say("done boss"),
		);
		const sent = JSON.stringify(
			await modelView([asked, finished, asked, reread, asked]),
		);

		expect(sent).not.toContain("the script as it was");
		expect(sent).toContain("the script as it stands");
	});

	it("drops a finished turn's reasoning and keeps its edits", async () => {
		const sent = JSON.stringify(await modelView([asked, finished, asked]));

		expect(sent).not.toContain("reasoning");
		expect(sent).toContain("Applied 1 operation.");
	});

	it("keeps a finished turn's look as a look, without the image", async () => {
		const looked = turnWith("m2", say("let me see"), look, step, say("cute"));
		const [, , result] = await modelView([asked, looked, asked]);

		expect(result).toMatchObject({
			role: "tool",
			content: [
				{
					type: "tool-result",
					toolName: "view_result",
					output: cleared,
				},
			],
		});
	});

	it("keeps every reading the turn in flight has taken", async () => {
		const inFlight = turnWith(
			"m2",
			read("a", "the script as it was"),
			edit,
			read("b", "the script as it stands"),
		);
		const sent = JSON.stringify(await modelView([asked, inFlight]));

		expect(sent).toContain("the script as it was");
		expect(sent).toContain("the script as it stands");
	});

	it("keeps what the turn in flight has read when the user adds to it", async () => {
		const looked = turnWith("m2", say("let me see"), look);
		const [, , result] = await modelView([asked, looked, asked]);

		expect(result).toMatchObject({
			role: "tool",
			content: [{ toolName: "view_result", output: { type: "content" } }],
		});
	});

	it("keeps the reasoning of the turn in flight, which is signed with its calls", async () => {
		const inFlight = turnWith("m2", thought("first"), read("a", "was"));
		const [, thinking] = await modelView([asked, inFlight]);

		expect(thinking).toMatchObject({
			role: "assistant",
			content: [
				{ type: "reasoning", text: "first" },
				{ type: "tool-call", toolName: "read_script" },
			],
		});
	});
});

describe("parseSentMessages", () => {
	it("reads a message the editor sent", async () => {
		const messages = await parseSentMessages([
			{
				id: "m1",
				role: "user",
				parts: [{ type: "text", text: "make it shorter" }],
			},
		]);

		expect(messages).toMatchObject([{ id: "m1", role: "user" }]);
	});

	it("reads a step carrying what a tool returned", async () => {
		const messages = await parseSentMessages([
			{
				id: "m2",
				role: "assistant",
				parts: [
					{
						type: "tool-read_script",
						toolCallId: "c1",
						state: "output-available",
						input: {},
						output: "the script",
					},
				],
			},
		]);

		expect(messages?.[0]?.parts).toHaveLength(1);
	});

	it("refuses a message in the wrong shape rather than throwing", async () => {
		await expect(parseSentMessages([{ role: "wizard" }])).resolves.toBeNull();
	});

	it("refuses an unanswered call carrying input its own tool cannot take", async () => {
		const messages = await parseSentMessages([
			{
				id: "m3",
				role: "assistant",
				parts: [
					{
						type: "tool-edit_script",
						toolCallId: "c1",
						state: "input-available",
						input: { brief: "not ops" },
					},
				],
			},
		]);

		expect(messages).toBeNull();
	});

	it("refuses a step claiming a tool returned something other than text", async () => {
		const messages = await parseSentMessages([
			{
				id: "m4",
				role: "assistant",
				parts: [
					{
						type: "tool-read_script",
						toolCallId: "c1",
						state: "output-available",
						input: {},
						output: { not: "a string" },
					},
				],
			},
		]);

		expect(messages).toBeNull();
	});
});

describe("parseSloppyMessages", () => {
	it("reads a conversation nobody has said anything in yet", async () => {
		await expect(parseSloppyMessages([])).resolves.toEqual([]);
	});

	it("reads the rows of a conversation that has run", async () => {
		const messages = await parseSloppyMessages([
			{ id: "m1", role: "user", parts: [{ type: "text", text: "hi" }] },
			{
				id: "m2",
				role: "assistant",
				parts: [{ type: "text", text: "ok boss" }],
			},
		]);

		expect(messages.map((message) => message.id)).toEqual(["m1", "m2"]);
	});

	it("reads stored tool calls without checking them against today's tools", async () => {
		const call = (type: string, input: unknown) => ({
			type,
			toolCallId: type,
			state: "input-available",
			input,
		});
		const messages = await parseSloppyMessages([
			{
				id: "m1",
				role: "assistant",
				parts: [
					call("tool-set_default_model", {
						type: "video",
						provider: "openslop",
						model: "a model the catalog dropped",
					}),
					call("tool-a_tool_since_renamed", {}),
				],
			},
		]);

		expect(messages[0]?.parts).toHaveLength(2);
	});
});
