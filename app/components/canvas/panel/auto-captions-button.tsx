"use client";

import { useSlateSelector } from "slate-react";
import { shallow } from "zustand/shallow";
import { Button } from "@/components/ui/button";
import { MagicCaptions } from "@/components/ui/icon";
import {
	autoCaptionElements,
	isCaptioning,
	planCaptions,
	withoutCaptions,
} from "@/lib/captions/auto-captions";
import { plural } from "@/lib/format";
import {
	useGenerationQueue,
	useQueueSelector,
} from "@/lib/generation/generation-queue-provider";
import type { GenerationQueue } from "@/lib/generation/queue";
import { useGenerateCaptions } from "../hooks/use-element-captions";

function describe(captioning: boolean, pending: number) {
	if (captioning) return "Captioning…";
	if (pending === 0) return "No elements to caption";
	return `Caption ${pending} ${plural(pending, "element")}`;
}

/** Generates speech to text for every captionable element that has a result and no words yet. */
export function AutoCaptionsButton() {
	const queue = useGenerationQueue();
	const generateCaptions = useGenerateCaptions();

	const captionable = useSlateSelector(
		(editor) => autoCaptionElements(editor.children),
		shallow,
	);
	const uncaptioned = (q: GenerationQueue) =>
		planCaptions(withoutCaptions(captionable, q.getResult), q.getGeneration)
			.ready;
	const pending = useQueueSelector((q) => uncaptioned(q).length);
	const captioning = useQueueSelector((q) =>
		captionable.some(({ id }) => isCaptioning(q.getGeneration, id)),
	);

	return (
		<Button
			size="sm"
			variant="generate"
			className="w-full"
			tooltip={describe(captioning, pending)}
			unavailable={captioning || pending === 0}
			onClick={() => generateCaptions(uncaptioned(queue))}
		>
			<MagicCaptions />
			Auto captions
		</Button>
	);
}
