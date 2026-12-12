// @vitest-environment happy-dom

import { act } from "react";
import { createRoot } from "react-dom/client";
import { Thumbnail } from "@remotion/player";
import { describe, expect, it } from "vitest";
import { CaptionLineContext } from "@/components/captions/caption-line";
import { toCaption } from "@/lib/captions/word-captions";
import { layoutCaptions } from "@/lib/render/caption-rule";
import type { ResolvedElement } from "@/lib/render/types";
import { layoutOf } from "@/lib/render/__tests__/_layout";
import { Captions } from "../captions";

const speech: ResolvedElement = {
	id: "nar",
	type: "speech",
	role: "overlay",
	layer: "audio",
	sceneId: "s1",
	sceneNumber: 1,
	prompt: "",
	url: "https://example.com/nar.mp3",
	trimDurationSec: 4,
	mediaDurationSec: 4,
	trimStartSec: 0,
	loops: 1,
	loop: false,
	volume: 10,
	motion: "none",
	captions: [
		toCaption("Hello", 0, 0.5),
		toCaption("world", 0.5, 1),
		toCaption("how", 2, 2.5),
		toCaption("are", 2.5, 3),
		toCaption("you", 3, 3.5),
	],
};

const layout = layoutOf([speech]);
const captions = layoutCaptions(layout);

function MarkedLine({ words }: { words: { text: string; active: boolean }[] }) {
	return (
		<p>
			{words.map(({ text, active }) => (active ? `[${text}]` : text)).join(" ")}
		</p>
	);
}

function shownAt(seconds: number, Line?: typeof MarkedLine) {
	const container = document.createElement("div");
	const thumbnail = (
		<Thumbnail
			component={Captions}
			inputProps={{ captions, style: layout.captionStyle }}
			compositionWidth={layout.width}
			compositionHeight={layout.height}
			durationInFrames={layout.totalFrames}
			fps={layout.fps}
			frameToDisplay={Math.round(seconds * layout.fps)}
		/>
	);
	const root = createRoot(container);
	act(() =>
		root.render(
			Line ? (
				<CaptionLineContext value={Line}>{thumbnail}</CaptionLineContext>
			) : (
				thumbnail
			),
		),
	);
	const shown = container.textContent;
	act(() => root.unmount());
	return shown;
}

describe("Captions", () => {
	it("shows the line being spoken, with the spoken word marked", () => {
		expect(shownAt(0.75, MarkedLine)).toBe("Hello [world] how");
		expect(shownAt(3.1, MarkedLine)).toBe("are [you]");
	});

	it("swaps to the next line on the frame it starts", () => {
		expect(shownAt(2.5, MarkedLine)).toBe("[are] you");
	});

	it("draws an exported line with the spaces between its words", () => {
		expect(shownAt(3.1)).toBe("are you");
	});
});
