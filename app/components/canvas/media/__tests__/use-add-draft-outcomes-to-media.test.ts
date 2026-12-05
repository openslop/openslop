// @vitest-environment happy-dom

import { act, createElement } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { asset } from "@/lib/canvas/__tests__/_assets";
import { buildNode } from "@/lib/generation/generation-graph";
import { GenerationQueue } from "@/lib/generation/queue";
import { buildCtx } from "@/lib/generation/__tests__/_context";
import type { NewFailedMedia } from "@/lib/project/media";
import type { Upload } from "@/lib/upload/upload-files";
import { useAddDraftOutcomesToMedia } from "../use-add-draft-outcomes-to-media";

const queue = new GenerationQueue();
vi.mock("@/lib/generation/generation-queue-provider", () => ({
	useGenerationQueue: () => queue,
}));

const { generate } = vi.hoisted(() => ({ generate: vi.fn() }));
vi.mock("@/lib/generation/generate-for-element", () => ({
	generateForElement: generate,
}));

const added: Upload[] = [];
const failed: NewFailedMedia[] = [];
const project = {
	addMedia: (media: Upload[]) => added.push(...media),
	addFailedMedia: (failure: NewFailedMedia) => failed.push(failure),
};
vi.mock("@/lib/project/use-project", () => ({
	useProject: <T>(select: (state: typeof project) => T) => select(project),
}));

function Probe() {
	useAddDraftOutcomesToMedia();
	return null;
}

let root: Root;

beforeEach(() => {
	added.length = 0;
	failed.length = 0;
	root = createRoot(document.createElement("div"));
	act(() => root.render(createElement(Probe)));
});

afterEach(() => act(() => root.unmount()));

describe("useAddDraftOutcomesToMedia", () => {
	it("adds a media draft version to the media with what it cost", () => {
		const draft = asset("asset_media_image", { text: "A wizard" });

		queue.commitResult(buildNode(draft, buildCtx([draft])), {
			imageUrl: "https://blob/wizard.png",
			durationSec: 0,
			costUsd: 0.05,
		});

		expect(added).toEqual([
			{
				kind: "image",
				name: "image",
				url: "https://blob/wizard.png",
				costUsd: 0.05,
			},
		]);
	});

	it("adds a media draft's failure to the failed media with its error", async () => {
		const draft = asset("asset_media_image", { text: "A wizard" });
		generate.mockRejectedValue(new Error("Out of credits"));

		queue.enqueueGraph([buildNode(draft, buildCtx([draft]))]);
		await vi.waitFor(() => expect(failed).toHaveLength(1));

		expect(failed).toEqual([
			{ kind: "image", name: "image", error: "Out of credits" },
		]);
		expect(added).toEqual([]);
	});

	it("leaves results of anything but a draft out of the media", () => {
		const avatar = asset("asset_avatar", { name: "Mia", text: "A girl" });

		queue.commitResult(buildNode(avatar, buildCtx([avatar])), {
			imageUrl: "https://blob/mia.png",
			durationSec: 0,
		});

		expect(added).toEqual([]);
	});

	it("stops adding versions once unmounted", () => {
		act(() => root.unmount());
		const draft = asset("asset_media_image", { text: "A wizard" });

		queue.commitResult(buildNode(draft, buildCtx([draft])), {
			imageUrl: "https://blob/wizard.png",
			durationSec: 0,
		});

		expect(added).toEqual([]);
	});
});
