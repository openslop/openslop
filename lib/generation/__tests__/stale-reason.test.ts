import { describe, expect, it } from "vitest";
import { element } from "@/lib/canvas/__tests__/_assets";
import type { GenerationNode } from "../graph";
import type { NodeInputs } from "../inputs";
import { GenerationQueue } from "../queue";
import { hasEditsSinceResult, staleReason } from "../stale-reason";
import { versionWith } from "./_generations";
import { imageNode, inputsFor } from "./_graph";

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
});

describe("hasEditsSinceResult", () => {
	const image = (prompt: string, model: string) =>
		element("a", "image", prompt, { model });
	const version = versionWith(
		{ imageUrl: "a.png", durationSec: 0 },
		{ inputs: inputsFor("a knight", { model: "fast" }) },
	);

	it("is false for the prompt and attributes that produced the result", () => {
		expect(hasEditsSinceResult(image("a knight", "fast"), version)).toBe(false);
	});

	it("is true when the prompt changed", () => {
		expect(hasEditsSinceResult(image("a wizard", "fast"), version)).toBe(true);
	});

	it("is true when an attribute changed", () => {
		expect(hasEditsSinceResult(image("a knight", "slow"), version)).toBe(true);
	});
});
