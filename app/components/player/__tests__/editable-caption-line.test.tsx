// @vitest-environment happy-dom

import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import {
	click,
	noHistory,
	type,
} from "@/app/components/canvas/__tests__/_mount";
import { toCaption } from "@/lib/captions/word-captions";
import { GenerationQueueProvider } from "@/lib/generation/generation-queue-provider";
import { imageNode } from "@/lib/generation/__tests__/_graph";
import { QueueReader } from "@/lib/generation/__tests__/_queue-reader";
import { readyOutcome } from "@/lib/generation/__tests__/_generations";
import type { GenerationQueue } from "@/lib/generation/queue";
import { VideoSettingsSchema } from "@/lib/project/video-settings";
import { EditableCaptionLine } from "../editable-caption-line";

vi.mock("../player-control-context", () => ({
	usePlayerControl: () => ({ player: null }),
}));

vi.mock("@/lib/generation/generate-for-element", () => ({
	generateForElement: () => new Promise(() => {}),
}));

const speech = { id: "speech", type: "speech" } as const;
const words = ["one", "two", "three", "four"].map((text, at) =>
	toCaption(text, at, at + 1),
);

let queue: GenerationQueue;

const container = document.body.appendChild(document.createElement("div"));
let root: Root;

beforeEach(() => {
	root = createRoot(container);
	act(() =>
		root.render(
			<GenerationQueueProvider
				initialState={{
					speech: readyOutcome({
						durationSec: 4,
						audioUrl: "https://example.com/speech.mp3",
						textTimestamps: words,
						originalTextTimestamps: words,
					}),
				}}
				storage={noHistory}
			>
				<QueueReader onRead={(read) => (queue = read)} />
				<EditableCaptionLine
					style={VideoSettingsSchema.parse({}).captionStyle}
					words={[
						{ text: "three", active: false },
						{ text: "four", active: false },
					]}
					fontSizePx={24}
					element={speech}
					firstWordIndex={2}
				/>
			</GenerationQueueProvider>,
		),
	);
});

afterEach(() => act(() => root.unmount()));

async function retype(word: string, text: string, key: string) {
	await click(`button[aria-label="Edit caption word: ${word}"]`);
	const field = container.querySelector("input");
	if (!field) throw new Error("no caption field opened");
	await type(field, text);
	act(() => {
		field.dispatchEvent(new KeyboardEvent("keydown", { key, bubbles: true }));
	});
}

const savedWords = () =>
	queue.getResult("speech")?.textTimestamps?.map(({ text }) => text);

it("saves a retyped word over that word in the element's captions", async () => {
	await retype("four", "five", "Enter");

	expect(savedWords()).toEqual(["one", "two", "three", "five"]);
});

it("keeps the captions when the edit is cancelled with Escape", async () => {
	await retype("four", "five", "Escape");

	expect(savedWords()).toEqual(["one", "two", "three", "four"]);
});

it("offers no word to edit while the speech regenerates, which would drop the edit", async () => {
	await act(async () => queue.enqueueGraph([imageNode("speech")]));

	expect(container.textContent).toBe("three four");
	expect(container.querySelector("button")).toBeNull();
});
