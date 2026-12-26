import {
	afterEach,
	beforeEach,
	describe,
	expect,
	it,
	vi,
	type Mock,
} from "vitest";
import { DEFAULT_MODELS } from "@/lib/connectors/models";
import type { AssetResult } from "@/lib/connectors/types";
import type { generateForElement } from "@/lib/generation/generate-for-element";
import { GenerationQueue } from "@/lib/generation/queue";
import {
	EMPTY_GENERATION,
	errorOf,
	versionOf,
} from "@/lib/generation/element-generation";
import { imageNode } from "@/lib/generation/__tests__/_graph";
import type { CommittedVersion } from "@/lib/generation/versions";
import { createProjectStore, ProjectDataSchema } from "@/lib/project/store";
import {
	captionsNodeId,
	elementCaptionsNode,
	mediaCaptionsNode,
} from "../captions-job";
import { toCaption } from "../word-captions";

let generateMock: Mock<typeof generateForElement>;

vi.mock("@/lib/generation/generate-for-element", () => ({
	generateForElement: (...args: Parameters<typeof generateForElement>) =>
		generateMock(...args),
}));

const spoken = { audioUrl: "https://example.com/a.wav", durationSec: 2 };
const heard = [toCaption("hi", 0, 1)];
const element = { id: "speech", type: "speech" } as const;

let queue: GenerationQueue;
const stt = () =>
	elementCaptionsNode(queue, element, DEFAULT_MODELS.captions, "project-1");

describe("an element's captions job", () => {
	let stopRecording: () => void;
	let record: Mock<(version: CommittedVersion) => void>;

	beforeEach(async () => {
		vi.useFakeTimers();
		generateMock = vi.fn<typeof generateForElement>();
		queue = new GenerationQueue();
		record = vi.fn();
		stopRecording = queue.onCommitted(record);
		generateMock.mockResolvedValue(spoken);
		queue.enqueueGraph([imageNode("speech")]);
		await vi.runAllTimersAsync();
	});

	afterEach(() => {
		stopRecording();
		vi.useRealTimers();
	});

	it("lands the words on the element, under its inputs, and records no version of their own", async () => {
		const made = versionOf(queue.getGeneration("speech"))?.inputs;
		generateMock.mockResolvedValue({ durationSec: 2, textTimestamps: heard });
		queue.enqueueGraph([stt()]);
		await vi.runAllTimersAsync();

		expect(versionOf(queue.getGeneration("speech"))).toMatchObject({
			result: {
				...spoken,
				textTimestamps: heard,
				originalTextTimestamps: heard,
			},
			inputs: made,
		});
		expect(queue.getGeneration(captionsNodeId("speech"))).toEqual(
			EMPTY_GENERATION,
		);
		expect(record.mock.calls.map(([version]) => version.elementId)).toEqual([
			"speech",
			"speech",
		]);
	});

	it("fails, leaving the element alone, when it was regenerated meanwhile", async () => {
		const landing = Promise.withResolvers<AssetResult>();
		generateMock.mockReturnValue(landing.promise);
		queue.enqueueGraph([stt()]);
		await vi.advanceTimersByTimeAsync(0);
		const remade = { ...spoken, audioUrl: "https://example.com/b.wav" };
		queue.commitResult(imageNode("speech"), remade);

		landing.resolve({ durationSec: 2, textTimestamps: heard });
		await vi.runAllTimersAsync();

		expect(queue.getResult("speech")).toEqual(remade);
		expect(errorOf(queue.getGeneration(captionsNodeId("speech")))).toMatch(
			/changed/,
		);
	});

	it("keeps the words an element has when captioning returns none", async () => {
		const captioned = {
			...spoken,
			textTimestamps: heard,
			originalTextTimestamps: heard,
		};
		queue.commitResult(imageNode("speech"), captioned);
		generateMock.mockResolvedValue({ durationSec: 2 });
		queue.enqueueGraph([stt()]);
		await vi.runAllTimersAsync();

		expect(queue.getResult("speech")).toEqual(captioned);
		expect(errorOf(queue.getGeneration(captionsNodeId("speech")))).toMatch(
			/no words/,
		);
	});

	it("captions the current result, and never regenerates it", async () => {
		generateMock.mockClear();
		generateMock.mockResolvedValue({ durationSec: 2, textTimestamps: heard });
		queue.enqueueGraph([stt()]);
		await vi.runAllTimersAsync();

		expect(generateMock).toHaveBeenCalledTimes(1);
		expect(generateMock.mock.calls[0][0].inputs.attributes).toEqual({
			mediaUrl: spoken.audioUrl,
		});
	});

	it("captions a video from its own footage", async () => {
		const footage = { videoUrl: "https://example.com/v.mp4", durationSec: 2 };
		queue.commitResult(imageNode("speech"), footage);
		generateMock.mockResolvedValue({ durationSec: 2, textTimestamps: heard });
		queue.enqueueGraph([stt()]);
		await vi.runAllTimersAsync();

		expect(queue.getResult("speech")?.textTimestamps).toEqual(heard);
	});

	it("refuses a result with no sound", () => {
		queue.commitResult(imageNode("speech"), { durationSec: 0 });

		expect(stt).toThrow(/no sound/);
	});
});

describe("a library file's captions job", () => {
	const song = {
		name: "song",
		kind: "audio" as const,
		url: "https://example.com/song.mp3",
	};
	const storeWith = (media = [song]) =>
		createProjectStore(ProjectDataSchema.parse({ media }));

	it("lands the words on the file and leaves no outcome behind", async () => {
		queue = new GenerationQueue();
		const store = storeWith();
		generateMock = vi
			.fn<typeof generateForElement>()
			.mockResolvedValue({ durationSec: 2, textTimestamps: heard });
		const node = mediaCaptionsNode(
			store,
			song,
			DEFAULT_MODELS.captions,
			"project-1",
		);

		queue.enqueueGraph([node]);
		await queue.settled([node.id]);

		expect(generateMock.mock.calls[0][0].inputs.attributes).toEqual({
			mediaUrl: song.url,
		});
		expect(store.getState().media[0].captions).toEqual(heard);
		expect(queue.outcomes()).toEqual({});
	});

	it("refuses a picture", () => {
		expect(() =>
			mediaCaptionsNode(
				storeWith(),
				{ ...song, kind: "image" },
				DEFAULT_MODELS.captions,
				"project-1",
			),
		).toThrow(/no audio/);
	});
});
