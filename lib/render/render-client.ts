import mapValues from "lodash/mapValues";
import { apiJson } from "@/lib/clients/http";
import { pollUpdates } from "@/lib/clients/poll";
import { playedTrim, trimCaptions } from "./clip-trim";
import { RenderHandle, RenderProgress } from "./render-api";
import type { Resolution } from "./resolutions";
import type { RenderLayout, Sequence } from "./types";

export type RenderUpdate = Exclude<RenderProgress, { type: "error" }>;

function withShownCaptions(sequence: Sequence): Sequence {
	const { element } = sequence;
	if (!element.captions) return sequence;
	const { firstWordIndex, words } = trimCaptions(
		element.captions,
		playedTrim(sequence),
	);
	const captions = element.captions.slice(
		firstWordIndex,
		firstWordIndex + words.length,
	);
	return { ...sequence, element: { ...element, captions } };
}

/** Each clip of an upload holds the whole file's words, and Vercel refuses a request over 4.5 MB. */
const toInputProps = (layout: RenderLayout): RenderLayout => ({
	...layout,
	series: layout.series.map(withShownCaptions),
	sequences: mapValues(layout.sequences, (list) =>
		list?.map(withShownCaptions),
	),
});

/** A render that fails upstream throws, so callers handle one error path. */
export async function* runRender(
	layout: RenderLayout,
	resolution: Resolution,
): AsyncGenerator<RenderUpdate> {
	const handle = await apiJson("/api/render", RenderHandle, {
		method: "POST",
		body: { inputProps: toInputProps(layout), resolution },
	});
	yield { type: "progress", progress: 0 };

	const fetchProgress = () =>
		apiJson("/api/render/progress", RenderProgress, {
			method: "POST",
			body: handle,
		});
	for await (const update of pollUpdates(fetchProgress)) {
		if (update.type === "error") throw new Error(update.message);
		yield update;
		if (update.type === "done") return;
	}
}
