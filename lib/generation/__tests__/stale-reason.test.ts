import { describe, expect, it } from "vitest";
import type { GenerationNode } from "../graph";
import type { NodeInputs } from "../inputs";
import { GenerationQueue } from "../queue";
import { hasEditsSinceResult, staleReason } from "../stale-reason";
import { imageNode } from "./_graph";

const node = (
	id: string,
	{
		dependsOn = {},
		...inputs
	}: Partial<NodeInputs> & { dependsOn?: Record<string, GenerationNode> } = {},
): GenerationNode => ({ ...imageNode(id, [], inputs), dependsOn });

const commit = (queue: GenerationQueue, target: GenerationNode, url: string) =>
	queue.commitResult(target, { imageUrl: url, durationSec: 0 });

describe("staleReason", () => {
	it("is null for a node that has never generated", () => {
		expect(staleReason(node("a"), new GenerationQueue())).toBeNull();
	});

	it("is null right after a result is committed", () => {
		const queue = new GenerationQueue();
		commit(queue, node("a"), "a.png");
		expect(staleReason(node("a"), queue)).toBeNull();
	});

	it("names the prompt when only the prompt changed", () => {
		const queue = new GenerationQueue();
		commit(queue, node("a", { prompt: "a knight" }), "a.png");

		expect(staleReason(node("a", { prompt: "a wizard" }), queue)).toBe(
			"The prompt changed — regenerate to update",
		);
	});

	it("names the changed attribute rather than blaming the prompt", () => {
		const queue = new GenerationQueue();
		const withModel = (model: string) =>
			node("a", { attributes: { model, motion: "pan" } });
		commit(queue, withModel("fast"), "a.png");

		expect(staleReason(withModel("slow"), queue)).toBe(
			"Model changed — regenerate to update",
		);
	});

	it("names an attribute the element no longer carries", () => {
		const queue = new GenerationQueue();
		commit(queue, node("a", { attributes: { duration: "5" } }), "a.png");

		expect(staleReason(node("a"), queue)).toBe(
			"Duration changed — regenerate to update",
		);
	});

	it("names an upstream avatar by its character", () => {
		const queue = new GenerationQueue();
		const avatar = node("avatar");
		const image = node("a", {
			dependsOn: { "Red's avatar": avatar },
		});
		commit(queue, avatar, "red.png");
		commit(queue, image, "a.png");

		commit(queue, avatar, "red-v2.png");
		expect(staleReason(image, queue)).toBe(
			"Red's avatar changed — regenerate to update",
		);
	});

	it("names what it read verbatim, where an attribute is lowercased", () => {
		const queue = new GenerationQueue();
		const edited = (value: string) =>
			node("a", {
				attributes: { startFrame: value },
				reads: { "Red's voice": value },
			});
		commit(queue, edited("v1"), "a.png");

		expect(staleReason(edited("v2"), queue)).toBe(
			"Start frame and Red's voice changed — regenerate to update",
		);
	});

	it("names a dependency that is itself stale, even though its output has not changed", () => {
		const queue = new GenerationQueue();
		const avatar = (style: string) =>
			node("avatar", { reads: { "the art style": style } });
		const image = (style: string) =>
			node("a", {
				dependsOn: { "Red's avatar": avatar(style) },
			});

		commit(queue, avatar("noir"), "red.png");
		commit(queue, image("noir"), "a.png");

		expect(staleReason(image("watercolor"), queue)).toBe(
			"Red's avatar changed — regenerate to update",
		);
	});

	it("lists several causes together", () => {
		const queue = new GenerationQueue();
		const withStyle = (prompt: string, style: string) =>
			node("a", { prompt, reads: { "the art style": style } });
		commit(queue, withStyle("a knight", "watercolor"), "a.png");

		expect(staleReason(withStyle("a wizard", "noir"), queue)).toBe(
			"The prompt and the art style changed — regenerate to update",
		);
	});

	it("counts off the causes past the first three", () => {
		const queue = new GenerationQueue();
		const edited = (value: string) =>
			node("a", {
				prompt: value,
				attributes: { model: value, duration: value, motion: value },
			});
		commit(queue, edited("1"), "a.png");

		expect(staleReason(edited("2"), queue)).toBe(
			"The prompt, model, duration, and 1 more changed — regenerate to update",
		);
	});
});

describe("hasEditsSinceResult", () => {
	it("is false for a node that has never generated", () => {
		expect(hasEditsSinceResult(node("a"), new GenerationQueue())).toBe(false);
	});

	it("is false right after a result is committed", () => {
		const queue = new GenerationQueue();
		commit(queue, node("a"), "a.png");

		expect(hasEditsSinceResult(node("a"), queue)).toBe(false);
	});

	it("is true when the prompt changed", () => {
		const queue = new GenerationQueue();
		commit(queue, node("a", { prompt: "a knight" }), "a.png");

		expect(hasEditsSinceResult(node("a", { prompt: "a wizard" }), queue)).toBe(
			true,
		);
	});

	it("is true when an attribute changed", () => {
		const queue = new GenerationQueue();
		commit(queue, node("a", { attributes: { model: "fast" } }), "a.png");

		expect(
			hasEditsSinceResult(node("a", { attributes: { model: "slow" } }), queue),
		).toBe(true);
	});

	it("is false when only a read changed", () => {
		const queue = new GenerationQueue();
		const withStyle = (style: string) =>
			node("a", { reads: { "the art style": style } });
		commit(queue, withStyle("noir"), "a.png");

		expect(hasEditsSinceResult(withStyle("watercolor"), queue)).toBe(false);
	});

	it("is false when only an upstream result changed", () => {
		const queue = new GenerationQueue();
		const avatar = node("avatar");
		const image = node("a", { dependsOn: { "Red's avatar": avatar } });
		commit(queue, avatar, "red.png");
		commit(queue, image, "a.png");

		commit(queue, avatar, "red-v2.png");
		expect(hasEditsSinceResult(image, queue)).toBe(false);
	});

	it("is true for local edits even when an upstream result changed too", () => {
		const queue = new GenerationQueue();
		const avatar = node("avatar");
		const image = (prompt: string) =>
			node("a", { prompt, dependsOn: { "Red's avatar": avatar } });
		commit(queue, avatar, "red.png");
		commit(queue, image("a knight"), "a.png");

		commit(queue, avatar, "red-v2.png");
		expect(hasEditsSinceResult(image("a wizard"), queue)).toBe(true);
	});
});
