import { apiJson } from "@/lib/clients/http";
import { pollUpdates } from "@/lib/clients/poll";
import { RenderHandle, RenderProgress } from "./render-api";
import type { Resolution } from "./resolutions";
import type { RenderLayout } from "./types";

export type RenderUpdate = Exclude<RenderProgress, { type: "error" }>;

/** A render that fails upstream throws, so callers handle one error path. */
export async function* runRender(
	layout: RenderLayout,
	resolution: Resolution,
): AsyncGenerator<RenderUpdate> {
	const handle = await apiJson("/api/render", RenderHandle, {
		method: "POST",
		body: { inputProps: layout, resolution },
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
