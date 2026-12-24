import { beforeEach, describe, expect, it, vi } from "vitest";
import { asset, element, makeEditor } from "@/lib/canvas/__tests__/_assets";
import { scene } from "@/lib/canvas/__tests__/_fixtures";
import { getCanvasElements } from "@/lib/canvas/assets";
import type { AssetResult } from "@/lib/connectors/types";
import { createProjectStore, type ProjectStore } from "@/lib/project/store";
import { buildNode } from "../generation-graph";
import { GenerationQueue } from "../queue";
import { buildCtx } from "./_context";

vi.mock("react", () => ({
	useCallback: <T>(fn: T) => fn,
	useEffect: (effect: () => void) => effect(),
}));

const editor = makeEditor();

let store: ProjectStore;
vi.mock("@/lib/project/project-store-provider", () => ({
	useProjectStoreHandle: () => store,
}));

// No image capacity, so every queued node stays queued.
let queue: GenerationQueue;
vi.mock("../generation-queue-provider", () => ({
	useGenerationQueue: () => queue,
}));
vi.mock("../use-build-context", () => ({
	useBuildContext: () => () => buildCtx(getCanvasElements(editor.children)),
}));

const generate = vi.hoisted(() => vi.fn<() => Promise<AssetResult>>());
vi.mock("@/lib/connectors/factory", async (importOriginal) => ({
	...(await importOriginal<typeof import("@/lib/connectors/factory")>()),
	createConnector: () => ({ generate }),
}));

const { useAutoGenerate, useRequeueStaleResults } =
	await import("../use-auto-generate");

const status = (id: string) => queue.getJob(id)?.state ?? "idle";

beforeEach(() => {
	store = createProjectStore();
	queue = new GenerationQueue({ limits: { image: 0 } });
	editor.children = [
		scene([element("a", "image", "a cat"), element("b", "image", "a dog")]),
	];
});

describe("useAutoGenerate", () => {
	it("does nothing while YOLO mode is off", () => {
		useAutoGenerate()();

		expect([status("a"), status("b")]).toEqual(["idle", "idle"]);
	});

	it("in YOLO mode, generates just the elements named", () => {
		store.getState().setYoloMode(true);

		useAutoGenerate()(["b"]);

		expect([status("a"), status("b")]).toEqual(["idle", "queued"]);
	});

	it("in YOLO mode, generates everything in the scenes when none are named", () => {
		store.getState().setYoloMode(true);

		useAutoGenerate()();

		expect([status("a"), status("b")]).toEqual(["queued", "queued"]);
	});
});

describe("useRequeueStaleResults", () => {
	const RESULT = { imageUrl: "https://a.png", durationSec: 0 };

	const nodeFrom = (text: string) => {
		const elements = [element("a", "image", text)];
		return buildNode(elements[0], buildCtx(elements));
	};

	const land = async (text: string) => {
		generate.mockResolvedValueOnce(RESULT);
		queue.enqueueGraph([nodeFrom(text)]);
		await vi.waitFor(() => expect(queue.getResult("a")).toEqual(RESULT));
	};

	beforeEach(() => {
		queue = new GenerationQueue();
		generate.mockReset().mockReturnValue(new Promise(() => {}));
	});

	it("in YOLO mode, generates a result again that lands out of date", async () => {
		store.getState().setYoloMode(true);
		useRequeueStaleResults();

		await land("a kitten");

		expect(status("a")).toBe("generating");
	});

	it("holds what depends on a result that lands out of date until its replacement lands", async () => {
		store.getState().setYoloMode(true);
		useRequeueStaleResults();
		const avatarOf = (text: string) =>
			asset("asset_avatar", { name: "Red", text });
		const avatar = avatarOf("A girl in red");
		const picture = element("a", "image", "{{Red}} waves");
		const before = [{ ...avatarOf("A girl in blue"), id: avatar.id }, picture];
		editor.children = [avatar, scene([picture])];
		generate.mockResolvedValueOnce(RESULT);

		queue.enqueueGraph([buildNode(picture, buildCtx(before))]);
		await vi.waitFor(() => expect(queue.getResult(avatar.id)).toEqual(RESULT));

		expect([status(avatar.id), status("a")]).toEqual(["generating", "queued"]);
	});

	it("leaves a result that lands current", async () => {
		store.getState().setYoloMode(true);
		useRequeueStaleResults();

		await land("a cat");

		expect(status("a")).toBe("idle");
	});

	it("leaves a stale result alone while YOLO mode is off", async () => {
		useRequeueStaleResults();

		await land("a kitten");

		expect(status("a")).toBe("idle");
	});

	it("leaves a stale result the user edits by hand", async () => {
		store.getState().setYoloMode(true);
		queue.commitResult(nodeFrom("a kitten"), RESULT);
		useRequeueStaleResults();

		queue.reviseResult({ id: "a", type: "image" }, (result) => ({
			...result,
			durationSec: 1,
		}));
		await Promise.resolve();

		expect(status("a")).toBe("idle");
	});
});
