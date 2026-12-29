import get from "lodash/get";
import isString from "lodash/isString";
import { parsePartialJson, type UIMessageChunk } from "ai";

type Call = {
	id: string;
	field: string;
	write: (text: string) => void;
	json: string;
	written: number;
	timer?: ReturnType<typeof setTimeout>;
};

const writeNewText = (call: Call, input: unknown) => {
	const text: unknown = get(input, call.field);
	// A repaired partial escape can parse shorter than the last read, so never rewind.
	if (!isString(text) || text.length <= call.written) return;
	const newText = text.slice(call.written);
	call.written = text.length;
	call.write(newText);
};

/** Waits out the turn, since a write per token falls behind the stream. */
const writeSoon = (
	call: Call,
	controller: TransformStreamDefaultController<UIMessageChunk>,
) => {
	call.timer ??= setTimeout(async () => {
		call.timer = undefined;
		try {
			writeNewText(call, (await parsePartialJson(call.json)).value);
		} catch (error) {
			controller.error(error);
		}
	});
};

/** Passes chunks through, writing each tapped tool's `fields` entry as its input streams in; tapped calls come one at a time. */
export function tapToolInputText(
	fields: ReadonlyMap<string, string>,
	open: () => (text: string) => void,
): TransformStream<UIMessageChunk, UIMessageChunk> {
	let call: Call | undefined;
	const start = (id: string, field: string): Call => ({
		id,
		field,
		write: open(),
		json: "",
		written: 0,
	});

	return new TransformStream({
		transform(chunk, controller) {
			controller.enqueue(chunk);
			switch (chunk.type) {
				case "tool-input-start": {
					const field = fields.get(chunk.toolName);
					if (field) call = start(chunk.toolCallId, field);
					return;
				}
				case "tool-input-delta": {
					if (call?.id !== chunk.toolCallId) return;
					call.json += chunk.inputTextDelta;
					writeSoon(call, controller);
					return;
				}
				case "tool-input-available": {
					const field = fields.get(chunk.toolName);
					if (!field) return;
					const done =
						call?.id === chunk.toolCallId
							? call
							: start(chunk.toolCallId, field);
					call = undefined;
					writeNewText(done, chunk.input);
				}
			}
		},
	});
}
