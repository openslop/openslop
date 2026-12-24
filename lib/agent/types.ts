import { z } from "zod";
import type {
	DataUIPart,
	InferUIDataParts,
	InferUITools,
	TextUIPart,
	UIMessage,
} from "ai";
import { ElementStateSchema } from "./element-state";
import { SLOPPY_TOOLS } from "./tools/registry";

/** Carried on the message, so one turn stays one row however many steps it took. */
export const sloppyMetadataSchema = z.object({
	startedAt: z.number().optional(),
	endedAt: z.number().optional(),
	/** One per run of steps; a run with no end is still going. */
	runs: z
		.array(z.object({ startedAt: z.number(), endedAt: z.number().optional() }))
		.optional(),
});
export type SloppyMetadata = z.infer<typeof sloppyMetadataSchema>;

export const SLOPPY_DATA = {
	/** How the elements of one `generate` call ended. */
	generation: z.array(ElementStateSchema),
};
export type SloppyData = InferUIDataParts<typeof SLOPPY_DATA>;

export type GenerationNotice = DataUIPart<SloppyData>;

export type QueuedPart = TextUIPart | GenerationNotice;

export type SloppyTools = InferUITools<typeof SLOPPY_TOOLS>;

/** The transcript's message, in the one shape both the panel and storage take. */
export type SloppyMessage = UIMessage<SloppyMetadata, SloppyData, SloppyTools>;
