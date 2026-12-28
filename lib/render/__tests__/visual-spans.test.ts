import { describe, expect, it } from "vitest";
import type { Descendant } from "slate";
import type { Version } from "@/lib/generation/element-generation";
import { versionWith } from "@/lib/generation/__tests__/_generations";
import { estimateVisualSpans } from "../visual-spans";
import { element, scene, words } from "./_script";

const spansOf = (
	script: Descendant[],
	versions: Record<string, Version> = {},
) => estimateVisualSpans(script, (id) => versions[id] ?? null);

describe("estimateVisualSpans", () => {
	it("gives a visual the speech that follows it, up to the next visual", () => {
		const image = element("image", "A forest.");
		const speech = element("speech", words(90));
		const next = element("image", "A clearing.");

		const [first, second] = spansOf([
			scene(image, speech, next, element("speech", words(180))),
		]);

		expect(first).toMatchObject({
			id: image.id,
			words: 90,
		});
		expect(second.words).toBe(180);
	});

	it("counts speech across scene boundaries, since only a visual ends a span", () => {
		const image = element("image", "A forest.");

		const [only] = spansOf([
			scene(image, element("speech", words(90))),
			scene(element("speech", words(90))),
		]);

		expect(only).toMatchObject({ words: 180, sceneNumber: 1 });
	});

	it("carries a video's duration, and none for a still", () => {
		const [video, still] = spansOf([
			scene(
				element("video", "A pan.", { duration: "8", trimStart: "1" }),
				element("image", "A forest."),
			),
		]);

		expect(video.duration?.sec).toBe(8);
		expect(still.duration).toBeUndefined();
	});

	it("carries no duration for an uploaded video, which keeps its own length", () => {
		const upload = element("video", "", { duration: "5" });

		const [span] = spansOf([scene(upload, element("speech", words(90)))], {
			[upload.id]: versionWith(
				{ videoUrl: "https://example.com/clip.mp4", durationSec: 60 },
				{ pinned: true },
			),
		});

		expect(span.duration).toBeUndefined();
	});

	it("carries no duration for a video with a trimEnd, which ends there however long it is", () => {
		const [span] = spansOf([
			scene(
				element("video", "A pan.", { duration: "8", trimEnd: "5" }),
				element("speech", words(90)),
			),
		]);

		expect(span.duration).toBeUndefined();
	});

	it("ignores silent elements and speech before the first visual", () => {
		const image = element("image", "A forest.");

		const spans = spansOf([
			scene(
				element("speech", words(180)),
				image,
				element("music", "Soft piano."),
				element("sound", "Wind"),
			),
		]);

		expect(spans).toEqual([
			{
				id: image.id,
				type: "image",
				sceneNumber: 1,
				words: 0,
			},
		]);
	});
});
