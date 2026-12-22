import { z } from "zod";
import { ASPECT_RATIO_DIMENSIONS } from "@/lib/project/aspect-ratio";
import { RESOLUTIONS } from "./resolutions";
import { DEFAULT_FPS } from "./types";

const LONGEST_RENDER_HOURS = 4;

// Lambda bills by the size and length `calculateMetadata` reads from these props, so both stay within what a real project reaches.
const RenderInputProps = z.union(
	Object.values(ASPECT_RATIO_DIMENSIONS).map(({ output }) =>
		z.looseObject({
			fps: z.literal(DEFAULT_FPS),
			width: z.literal(output.width),
			height: z.literal(output.height),
			totalFrames: z
				.int()
				.positive()
				.max(LONGEST_RENDER_HOURS * 60 * 60 * DEFAULT_FPS, {
					error: `Videos over ${LONGEST_RENDER_HOURS} hours can't be exported`,
				}),
		}),
	),
);

export const RenderRequest = z.object({
	inputProps: RenderInputProps,
	resolution: z.enum(RESOLUTIONS),
});

export type RenderRequest = z.infer<typeof RenderRequest>;

/** What a render on this machine names as its bucket. */
export const LOCAL_RENDER_BUCKET = "local";

// Both fields are forwarded to AWS as the bucket and key prefix the render is
// read from, so they are parsed down to the shapes Remotion actually mints.
export const RenderHandle = z.object({
	renderId: z.string().regex(/^[A-Za-z0-9-]{1,64}$/, "Invalid renderId"),
	bucketName: z.union([
		z.string().regex(/^remotionlambda-[a-z0-9-]{1,48}$/, "Invalid bucketName"),
		z.literal(LOCAL_RENDER_BUCKET),
	]),
});

/** Identifies an in-flight render: returned by `/api/render`, polled by progress. */
export type RenderHandle = z.infer<typeof RenderHandle>;

export const RenderProgress = z.discriminatedUnion("type", [
	z.object({ type: z.literal("progress"), progress: z.number() }),
	z.object({ type: z.literal("done"), url: z.string(), size: z.number() }),
	z.object({ type: z.literal("error"), message: z.string() }),
]);

export type RenderProgress = z.infer<typeof RenderProgress>;

/** Where a render runs: Lambda when hosted, this machine in local mode. */
export type RenderBackend = {
	start: (request: RenderRequest) => Promise<RenderHandle>;
	progress: (handle: RenderHandle) => Promise<RenderProgress>;
};
