// @vitest-environment happy-dom

import { act } from "react";
import type { Descendant } from "slate";
import { afterEach, describe, expect, it, vi } from "vitest";
import { TooltipProvider } from "@/components/ui/tooltip";
import {
	click,
	clickButton,
	mountOnCanvas,
	noHistory,
} from "@/app/components/canvas/__tests__/_mount";
import { EditorPanelProvider } from "@/app/components/canvas/panel/editor-panel-context";
import { asset } from "@/lib/canvas/__tests__/_assets";
import { updateElementText } from "@/lib/canvas/editor-ops";
import type { AssetResult } from "@/lib/connectors/types";
import { QueueReader } from "@/lib/generation/__tests__/_queue-reader";
import type { generateForElement } from "@/lib/generation/generate-for-element";
import { GenerationQueueProvider } from "@/lib/generation/generation-queue-provider";
import { LiveGraphProvider } from "@/lib/generation/live-graph-provider";
import type { GenerationQueue } from "@/lib/generation/queue";
import { ProjectProvider } from "@/lib/project/project-provider";
import { ProjectStoreProvider } from "@/lib/project/project-store-provider";
import { createProjectStore, type ProjectStore } from "@/lib/project/store";
import { account } from "@/lib/user/__tests__/_account";
import { AccountStoreProvider } from "@/lib/user/account-store-provider";
import { MediaPanel } from "../media-panel";
import { MediaPanelProvider } from "../media-panel-context";

vi.hoisted(() => {
	// happy-dom lacks getTargetRanges, which Slate needs to listen for beforeinput.
	Object.assign(InputEvent.prototype, { getTargetRanges: () => [] });
});
const { generate } = vi.hoisted(() => ({
	generate: vi.fn<typeof generateForElement>(() => new Promise(() => {})),
}));
vi.mock("@/lib/generation/generate-for-element", () => ({
	generateForElement: generate,
}));
vi.mock("@/app/components/canvas/workspace-context", () => ({
	useShowWorkspace: () => true,
}));

let queue: GenerationQueue;
let store: ProjectStore;
let canvas: ReturnType<typeof mountOnCanvas>;
afterEach(() => canvas.unmount());

const open = (drafts: Descendant[]) => {
	canvas = mountOnCanvas(drafts);
	store = createProjectStore();
	canvas.render(
		<ProjectProvider
			projectId="project-1"
			initialScript=""
			initialTranscript={[]}
		>
			<ProjectStoreProvider store={store}>
				<GenerationQueueProvider initialState={{}} storage={noHistory}>
					<QueueReader onRead={(read) => (queue = read)} />
					<LiveGraphProvider>
						<AccountStoreProvider account={account}>
							<TooltipProvider>
								<EditorPanelProvider>
									<MediaPanelProvider>
										<MediaPanel />
									</MediaPanelProvider>
								</EditorPanelProvider>
							</TooltipProvider>
						</AccountStoreProvider>
					</LiveGraphProvider>
				</GenerationQueueProvider>
			</ProjectStoreProvider>
		</ProjectProvider>,
	);
};

it("generates the draft of the type picked, and no other", async () => {
	const image = asset("asset_media_image", { text: "a red fox" });
	const video = asset("asset_media_video", { text: "a fox runs" });
	open([image, video]);

	await click('[aria-label="Type"] [aria-label="Video"]');
	await clickButton("Generate");

	expect(queue.getJob(video.id)).not.toBeNull();
	expect(queue.getJob(image.id)).toBeNull();
});

describe("a draft that is already generating", () => {
	const CANCEL = 'button[aria-label="Cancel generation"]';
	const promptsSent = () =>
		generate.mock.calls.map(([{ inputs }]) => inputs.prompt);
	const urls = () => store.getState().media.map(({ url }) => url);

	it("generates again from the prompt as it is at each click", async () => {
		const draft = asset("asset_media_image", { text: "a red fox" });
		open([draft]);

		await clickButton("Generate");
		await act(async () =>
			updateElementText(canvas.editor, draft.id, "a blue fox"),
		);
		await clickButton("Generate");

		expect(promptsSent()).toEqual(["a red fox", "a blue fox"]);
		expect(document.querySelectorAll(CANCEL)).toHaveLength(2);
	});

	it("adds what each job makes to the library, whichever lands first", async () => {
		const first = Promise.withResolvers<AssetResult>();
		const second = Promise.withResolvers<AssetResult>();
		generate
			.mockReturnValueOnce(first.promise)
			.mockReturnValueOnce(second.promise);
		open([asset("asset_media_image", { text: "a red fox" })]);
		await clickButton("Generate");
		await clickButton("Generate");

		await act(async () =>
			second.resolve({ imageUrl: "https://a/2", durationSec: 0 }),
		);
		expect(urls()).toEqual(["https://a/2"]);
		expect(document.querySelectorAll(CANCEL)).toHaveLength(1);

		await act(async () =>
			first.resolve({ imageUrl: "https://a/1", durationSec: 0 }),
		);
		expect(urls()).toEqual(["https://a/2", "https://a/1"]);
		expect(queue.isBusy()).toBe(false);
	});

	it("cancels one job and leaves the other", async () => {
		open([asset("asset_media_image", { text: "a red fox" })]);
		await clickButton("Generate");
		await clickButton("Generate");

		await click(CANCEL);

		const signals = generate.mock.calls.map(([, , signal]) => signal?.aborted);
		expect(signals).toEqual([true, false]);
		expect(document.querySelectorAll(CANCEL)).toHaveLength(1);
	});

	it("counts the jobs running, whatever the library is showing", async () => {
		open([asset("asset_media_image", { text: "a red fox" })]);
		await click('[aria-label="Media type"] [aria-label="Audio"]');
		await clickButton("Generate");
		await clickButton("Generate");

		expect(document.body.textContent).toContain("Generating 2");
	});

	describe("when a job fails", () => {
		const FAILED = 'button[aria-label="Generation failed: show error"]';
		const failures = () => document.querySelectorAll(FAILED).length;

		const openTwoJobs = async () => {
			vi.spyOn(console, "error").mockImplementation(() => {});
			const jobs = [
				Promise.withResolvers<AssetResult>(),
				Promise.withResolvers<AssetResult>(),
			] as const;
			for (const { promise } of jobs) generate.mockReturnValueOnce(promise);
			open([asset("asset_media_image", { text: "a red fox" })]);
			await clickButton("Generate");
			await clickButton("Generate");
			return jobs;
		};
		const fail = (job: PromiseWithResolvers<AssetResult>) =>
			act(async () => job.reject(new Error("Out of credits")));
		const land = (job: PromiseWithResolvers<AssetResult>) =>
			act(async () => job.resolve({ imageUrl: "https://a/1", durationSec: 0 }));

		it.each([
			["first", 0, 1],
			["second", 1, 0],
		] as const)(
			"keeps the %s job's error as the other lands, until the next job replaces it",
			async (_, failing, landing) => {
				const jobs = await openTwoJobs();
				await fail(jobs[failing]);
				await land(jobs[landing]);
				expect(failures()).toBe(1);

				await clickButton("Generate");

				expect(failures()).toBe(0);
				expect(document.querySelectorAll(CANCEL)).toHaveLength(1);
			},
		);

		it("clears every failed job's error with the next job", async () => {
			for (const job of await openTwoJobs()) await fail(job);
			expect(failures()).toBe(2);

			await clickButton("Generate");

			expect(failures()).toBe(0);
		});
	});
});
