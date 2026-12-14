// @vitest-environment happy-dom

import { act } from "react";
import { afterEach, expect, it, vi } from "vitest";
import { TooltipProvider } from "@/components/ui/tooltip";
import { captionsNodeId } from "@/lib/captions/captions-job";
import { toCaption } from "@/lib/captions/word-captions";
import {
	GenerationQueueProvider,
	useGenerationQueue,
} from "@/lib/generation/generation-queue-provider";
import type { GenerationQueue } from "@/lib/generation/queue";
import { resultQueue } from "@/lib/project/__tests__/_canvas";
import { ProjectProvider } from "@/lib/project/project-provider";
import { content, scene } from "@/app/components/canvas/__tests__/_fixtures";
import {
	mountOnCanvas,
	noHistory,
} from "@/app/components/canvas/__tests__/_mount";
import { AutoCaptionsButton } from "../auto-captions-button";

vi.mock("@/lib/generation/generate-for-element", () => ({
	generateForElement: () => new Promise(() => {}),
}));

const SPOKEN = { audioUrl: "https://audio/line.mp3", durationSec: 2 };
const WORDS = [toCaption("hello", 0, 0.4)];

let queue: GenerationQueue;
function Queue({ onRead }: { onRead: (queue: GenerationQueue) => void }) {
	onRead(useGenerationQueue());
	return null;
}

let canvas: ReturnType<typeof mountOnCanvas>;
afterEach(() => canvas.unmount());

it("captions only the lines that have no captions yet", async () => {
	canvas = mountOnCanvas([
		scene([
			content("speech", "fresh", "hello"),
			content("speech", "captioned", "hello again"),
		]),
	]);
	const outcomes = resultQueue({
		fresh: SPOKEN,
		captioned: {
			...SPOKEN,
			textTimestamps: WORDS,
			originalTextTimestamps: WORDS,
		},
	}).outcomes();
	canvas.render(
		<ProjectProvider
			projectId="project-1"
			initialScript=""
			initialTranscript={[]}
		>
			<GenerationQueueProvider initialState={outcomes} storage={noHistory}>
				<TooltipProvider>
					<AutoCaptionsButton />
					<Queue onRead={(read) => (queue = read)} />
				</TooltipProvider>
			</GenerationQueueProvider>
		</ProjectProvider>,
	);

	await act(async () =>
		Array.from(document.body.querySelectorAll("button"))
			.find((button) => button.textContent === "Auto captions")
			?.click(),
	);

	expect(queue.getJob(captionsNodeId("fresh"))).not.toBeNull();
	expect(queue.getJob(captionsNodeId("captioned"))).toBeNull();
});
