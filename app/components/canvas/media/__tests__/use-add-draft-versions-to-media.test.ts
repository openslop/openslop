// @vitest-environment happy-dom

import { act, createElement } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { asset } from "@/lib/canvas/__tests__/_assets";
import { buildNode } from "@/lib/generation/generation-graph";
import { GenerationQueue } from "@/lib/generation/queue";
import { buildCtx } from "@/lib/generation/__tests__/_context";
import type { NewMedia } from "@/lib/project/media";
import { useAddDraftVersionsToMedia } from "../use-add-draft-versions-to-media";

const { generate } = vi.hoisted(() => ({ generate: vi.fn() }));
vi.mock("@/lib/generation/generate-for-element", () => ({
	generateForElement: generate,
}));

const queue = new GenerationQueue();
vi.mock("@/lib/generation/generation-queue-provider", () => ({
	useGenerationQueue: () => queue,
}));

const added: NewMedia[] = [];
const addMedia = (media: NewMedia[]) => added.push(...media);
vi.mock("@/lib/project/use-project", () => ({
	useProject: () => addMedia,
}));

function Probe() {
	useAddDraftVersionsToMedia();
	return null;
}

let root: Root;

beforeEach(() => {
	added.length = 0;
	root = createRoot(document.createElement("div"));
	act(() => root.render(createElement(Probe)));
});

afterEach(() => act(() => root.unmount()));

describe("useAddDraftVersionsToMedia", () => {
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

	it("adds a media draft's failed version to the media with its error", async () => {
		const draft = asset("asset_media_image", { text: "A wizard" });
		generate.mockRejectedValue(new Error("Out of credits"));

		queue.enqueueGraph([buildNode(draft, buildCtx([draft]))]);
		await vi.waitFor(() => expect(added).toHaveLength(1));

		expect(added).toEqual([
			{
				state: "failed",
				kind: "image",
				name: "image",
				error: "Out of credits",
			},
		]);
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
