import { expect, it, vi } from "vitest";
import { resultQueue } from "@/lib/project/__tests__/_canvas";
import { generateNodes } from "../generate-nodes";
import { imageNode } from "./_graph";

vi.mock("../generate-for-element", () => ({
	generateForElement: () => new Promise(() => {}),
}));

it("queues what can generate, and says why it skipped the rest", () => {
	const queue = resultQueue({
		upload: { imageUrl: "cat.png", uploaded: true },
		current: { imageUrl: "dog.png" },
	});

	const report = generateNodes(queue, [
		imageNode("missing"),
		imageNode("current"),
		imageNode("blank", [], { prompt: "" }),
		imageNode("upload"),
	]);

	expect(report).toEqual({
		queued: ["missing", "current"],
		skipped: [
			{ id: "blank", reason: "has no prompt" },
			{ id: "upload", reason: "is the user's own file" },
		],
	});
	expect(queue.getJob("missing")).not.toBeNull();
	expect(queue.getJob("current")).not.toBeNull();
	expect(queue.getJob("blank")).toBeNull();
	expect(queue.getJob("upload")).toBeNull();
});
