// @vitest-environment happy-dom

import { afterEach, expect, it, vi } from "vitest";
import { TooltipProvider } from "@/components/ui/tooltip";
import { captionsNodeId } from "@/lib/captions/captions-job";
import { toCaption } from "@/lib/captions/word-captions";
import { GenerationQueueProvider } from "@/lib/generation/generation-queue-provider";
import { QueueReader } from "@/lib/generation/__tests__/_queue-reader";
import type { generateForElement } from "@/lib/generation/generate-for-element";
import type { GenerationQueue } from "@/lib/generation/queue";
import { resultQueue } from "@/lib/project/__tests__/_canvas";
import { EmptyProject } from "@/lib/project/__tests__/_empty-project";
import { ProjectStoreProvider } from "@/lib/project/project-store-provider";
import { createProjectStore, ProjectDataSchema } from "@/lib/project/store";
import { content, scene } from "@/lib/canvas/__tests__/_fixtures";
import {
	clickButton,
	mountOnCanvas,
	noHistory,
} from "@/app/components/canvas/__tests__/_mount";
import { AutoCaptionsButton } from "../auto-captions-button";

const generate = vi.hoisted(() =>
	vi.fn<typeof generateForElement>(() => new Promise(() => {})),
);
vi.mock("@/lib/generation/generate-for-element", () => ({
	generateForElement: generate,
}));

const SPOKEN = { audioUrl: "https://audio/line.mp3", durationSec: 2 };
const WORDS = [toCaption("hello", 0, 0.4)];
const INK_WHISPER = { provider: "cartesia", model: "Ink Whisper" } as const;

let queue: GenerationQueue;

let canvas: ReturnType<typeof mountOnCanvas>;
afterEach(() => canvas.unmount());

it("captions only the lines that have no captions yet, on the project's Captions model and language", async () => {
	canvas = mountOnCanvas([
		scene([
			content("speech", "fresh", "hello"),
			content("speech", "captioned", "hello again"),
		]),
	]);
	canvas.editor.defaultModels = () => ({ captions: INK_WHISPER });
	const outcomes = resultQueue({
		fresh: SPOKEN,
		captioned: {
			...SPOKEN,
			textTimestamps: WORDS,
			originalTextTimestamps: WORDS,
		},
	}).outcomes();
	canvas.render(
		<EmptyProject>
			<ProjectStoreProvider
				store={createProjectStore(
					ProjectDataSchema.parse({ scriptSettings: { language: "es" } }),
				)}
			>
				<GenerationQueueProvider initialState={outcomes} storage={noHistory}>
					<TooltipProvider>
						<AutoCaptionsButton />
						<QueueReader onRead={(read) => (queue = read)} />
					</TooltipProvider>
				</GenerationQueueProvider>
			</ProjectStoreProvider>
		</EmptyProject>,
	);

	await clickButton("Auto captions");

	expect(queue.getJob(captionsNodeId("fresh"))).not.toBeNull();
	expect(queue.getJob(captionsNodeId("captioned"))).toBeNull();
	expect(generate.mock.lastCall?.[0].request.model).toEqual(INK_WHISPER);
	expect(generate.mock.lastCall?.[0].inputs.attributes.language).toBe("es");
});
