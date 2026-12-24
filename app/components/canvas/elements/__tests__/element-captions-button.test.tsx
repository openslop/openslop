// @vitest-environment happy-dom

import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { TooltipProvider } from "@/components/ui/tooltip";
import { toCaption } from "@/lib/captions/word-captions";
import type { GenerationQueue } from "@/lib/generation/queue";
import { ProjectProvider } from "@/lib/project/project-provider";
import { resultQueue } from "@/lib/project/__tests__/_canvas";
import { content } from "@/lib/canvas/__tests__/_fixtures";
import {
	chooseMenuItem,
	clickButton,
	mountOnCanvas,
	openMenu,
} from "@/app/components/canvas/__tests__/_mount";
import { ElementCaptionsButton } from "../element-captions-button";

const LINE = content("speech", "line");
const ORIGINAL = [toCaption("hello", 0, 0.4)];
const EDITED = [toCaption("hullo", 0, 0.4)];

let queue: GenerationQueue;
vi.mock("@/lib/generation/generation-queue-provider", () => ({
	useGenerationQueue: () => queue,
	useQueueSelector: <T,>(select: (q: GenerationQueue) => T) => select(queue),
}));
vi.mock("../generate-controls-context", () => ({
	useGenerateControls: () => ({ result: queue.getResult(LINE.id), job: null }),
}));

let canvas: ReturnType<typeof mountOnCanvas>;

beforeEach(() => {
	queue = resultQueue({
		[LINE.id]: {
			audioUrl: "https://audio/line.mp3",
			textTimestamps: EDITED,
			originalTextTimestamps: ORIGINAL,
		},
	});
	canvas = mountOnCanvas();
	canvas.render(
		<ProjectProvider
			projectId="project-1"
			initialScript=""
			initialConversation={{ id: "conversation-1", messages: [] }}
		>
			<TooltipProvider>
				<ElementCaptionsButton element={LINE} />
			</TooltipProvider>
		</ProjectProvider>,
	);
});

afterEach(() => canvas.unmount());

const choose = async (item: string) => {
	await openMenu('button[aria-label^="Captions ready"]');
	await chooseMenuItem(item);
};

const words = () => queue.getResult(LINE.id)?.textTimestamps;

describe("ElementCaptionsButton", () => {
	it("puts back the generated words on Reset edits, keeping the captions", async () => {
		await choose("Reset edits");

		expect(words()).toEqual(ORIGINAL);
	});

	it("takes the captions off the line once Remove is confirmed", async () => {
		await choose("Remove captions");
		expect(words()).toEqual(EDITED);

		await clickButton("Remove captions");

		expect(words()).toBeUndefined();
	});
});
