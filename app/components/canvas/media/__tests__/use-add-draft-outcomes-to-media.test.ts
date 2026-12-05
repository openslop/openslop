// @vitest-environment happy-dom

import { createElement } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { mountOnCanvas } from "@/app/components/canvas/__tests__/_mount";
import { asset } from "@/lib/canvas/__tests__/_assets";
import { EMPTY_GENERATION } from "@/lib/generation/element-generation";
import { buildNode } from "@/lib/generation/generation-graph";
import { GenerationQueue } from "@/lib/generation/queue";
import { buildCtx } from "@/lib/generation/__tests__/_context";
import type { NewMedia } from "@/lib/project/media";
import { useAddDraftOutcomesToMedia } from "../use-add-draft-outcomes-to-media";

const queue = new GenerationQueue();
vi.mock("@/lib/generation/generation-queue-provider", () => ({
	useGenerationQueue: () => queue,
}));

const added: NewMedia[] = [];
const project = { addMedia: (media: NewMedia[]) => added.push(...media) };
vi.mock("@/lib/project/use-project", () => ({
	useProject: <T>(select: (state: typeof project) => T) => select(project),
}));

function Probe() {
	useAddDraftOutcomesToMedia();
	return null;
}

const draft = asset("asset_media_image", { text: "A wizard" });
let canvas: ReturnType<typeof mountOnCanvas>;

beforeEach(() => {
	added.length = 0;
	queue.discard(draft.id);
	canvas = mountOnCanvas([draft]);
	canvas.render(createElement(Probe));
});

afterEach(() => canvas.unmount());

describe("useAddDraftOutcomesToMedia", () => {
	it("adds a media draft version to the media with what it cost", () => {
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

	it("moves a media draft's failure out of the queue into the media", () => {
		queue.setError(draft.id, "Out of credits");

		expect(added).toEqual([
			{
				state: "failed",
				kind: "image",
				name: "image",
				error: "Out of credits",
			},
		]);
		expect(queue.getGeneration(draft.id)).toEqual(EMPTY_GENERATION);
	});

	it("leaves the failure of anything but a draft in the queue", () => {
		queue.setError("avatar-1", "Out of credits");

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
		canvas.unmount();
		canvas = mountOnCanvas();

		queue.commitResult(buildNode(draft, buildCtx([draft])), {
			imageUrl: "https://blob/wizard.png",
			durationSec: 0,
		});

		expect(added).toEqual([]);
	});
});
