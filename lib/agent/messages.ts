import {
	getToolName,
	isToolUIPart,
	safeValidateUIMessages,
	validateUIMessages,
	type ModelMessage,
	type ToolResultPart,
} from "ai";
import {
	retentionOf,
	SCRIPT_STREAM_FIELDS,
	SLOPPY_TOOLS,
} from "./tools/registry";
import { describeStates } from "./element-state";
import {
	SLOPPY_DATA,
	sloppyMetadataSchema,
	type GenerationNotice,
	type SloppyMessage,
} from "./types";

/** The last reply, which the editor may have added to or stopped, and what the user said since. */
export function messagesToSave(messages: SloppyMessage[]): SloppyMessage[] {
	const lastReplyIndex = messages.findLastIndex(
		({ role }) => role === "assistant",
	);
	return messages.slice(Math.max(lastReplyIndex, 0));
}

function trailingToolCalls(messages: SloppyMessage[]) {
	const last = messages.at(-1);
	return last?.role === "assistant" ? last.parts.filter(isToolUIPart) : [];
}

export function toolCallsMade(messages: SloppyMessage[]): number {
	return trailingToolCalls(messages).length;
}

const isStreamingScript = (part: SloppyMessage["parts"][number]) =>
	isToolUIPart(part) &&
	part.state === "input-streaming" &&
	SCRIPT_STREAM_FIELDS.has(getToolName(part));

const isUnanswered = (part: SloppyMessage["parts"][number]) =>
	isToolUIPart(part) && part.state === "input-available";

const isPending = (part: SloppyMessage["parts"][number]) =>
	isUnanswered(part) || isStreamingScript(part);

/** A call handed to the editor and not yet answered, or writing the canvas as it streams in, of any tool or of `tools`. */
export function hasPendingToolCall(
	messages: SloppyMessage[],
	tools?: ReadonlySet<string>,
): boolean {
	return trailingToolCalls(messages).some(
		(part) => isPending(part) && (!tools || tools.has(getToolName(part))),
	);
}

const UNANSWERED = "Stopped before the editor ran it";

/** A call the editor never answered, settled with `errorText` so nothing waits on it, and a script cut off mid-stream, dropped. Covers a turn stopped or failed mid-call, including one reloaded from storage. */
export function settleUnansweredCalls(
	messages: SloppyMessage[],
	errorText = UNANSWERED,
): SloppyMessage[] {
	return messages.map((message) => ({
		...message,
		parts: message.parts
			.filter((part) => !isStreamingScript(part))
			.map((part) =>
				isUnanswered(part)
					? { ...part, state: "output-error", errorText }
					: part,
			),
	}));
}

const cleared = (part: ToolResultPart): ToolResultPart => ({
	...part,
	output: { type: "text", value: "[Old tool result content cleared]" },
});

type LatestByTool = ReadonlyMap<string, ToolResultPart>;

const shouldClear = (part: ToolResultPart, latest: LatestByTool) => {
	switch (retentionOf(part.toolName)) {
		case "always":
			return false;
		case "turn":
			return true;
		case "latest":
			return part !== latest.get(part.toolName);
	}
};

const pruneFinished = (
	message: ModelMessage,
	latest: LatestByTool,
): ModelMessage => {
	if (message.role === "assistant" && typeof message.content !== "string")
		return {
			...message,
			content: message.content.filter((part) => part.type !== "reasoning"),
		};
	if (message.role === "tool")
		return {
			...message,
			content: message.content.map((part) =>
				part.type === "tool-result" && shouldClear(part, latest)
					? cleared(part)
					: part,
			),
		};
	return message;
};

const opensTurn = (
	message: ModelMessage,
	index: number,
	messages: ModelMessage[],
) => {
	const lastFromSloppy = messages
		.slice(0, index)
		.findLast(({ role }) => role !== "user");
	return message.role === "user" && lastFromSloppy?.role !== "tool";
};

/** Before the turn in flight is history: drop its reasoning and stale tool output. */
export function pruneTranscript(messages: ModelMessage[]): ModelMessage[] {
	const currentTurnStart = messages.findLastIndex(opensTurn);
	const latest: LatestByTool = new Map(
		messages
			.slice(0, currentTurnStart)
			.flatMap((message) => (message.role === "tool" ? message.content : []))
			.filter((part) => part.type === "tool-result")
			.map((part) => [part.toolName, part]),
	);
	return messages.map((message, index) =>
		index < currentTurnStart ? pruneFinished(message, latest) : message,
	);
}

export const noticeText = ({ data }: GenerationNotice): string =>
	`[Automatic message, not from the user] These elements finished generating:\n${describeStates(data)}`;

// Optional: the message a turn opens with carries no metadata yet.
const metadataSchema = sloppyMetadataSchema.optional();

/** Rows the server wrote, never held to today's tools; a row it cannot read back is a broken transcript, not a 400. */
export async function parseSloppyMessages(
	messages: unknown[],
): Promise<SloppyMessage[]> {
	// The validator refuses an empty array; a new conversation is one.
	if (messages.length === 0) return [];
	return validateUIMessages<SloppyMessage>({ messages, metadataSchema });
}

/** Messages off the wire. Null is the caller's 400, never a thrown 500. */
export async function parseSentMessages(
	messages: unknown[],
): Promise<SloppyMessage[] | null> {
	const parsed = await safeValidateUIMessages<SloppyMessage>({
		messages,
		metadataSchema,
		dataSchemas: SLOPPY_DATA,
		tools: SLOPPY_TOOLS,
	});
	return parsed.success ? parsed.data : null;
}
