import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import type { JobPoll, JobSubmission } from "@/lib/gateway/base";
import { JobElementSchema } from "@/lib/generation/inputs";
import type { AssetConnectorType, ModelRef } from "@/lib/connectors/types";
import { errorMessage } from "@/lib/errors";
import { fromKeys, keysOf } from "@/lib/utils";
import {
	cancelJob,
	createJob,
	findLiveElementJob,
	getJob,
	updateJob,
} from "./jobs";
import { enqueueJob } from "./job-queue";
import { failIfExpired } from "./job-deadline";
import {
	AUDIO_FIELDS,
	MUSIC_FIELDS,
	bodySchema,
	IMAGE_FIELDS,
	STT_FIELDS,
	TTS_FIELDS,
	VIDEO_FIELDS,
} from "./generation-schema";
import { withOwnedProject } from "./with-owned-project";
import { notFound } from "./response";
import { rowId } from "./request-schema-fields";
import type { RouteFamily } from "./route-families";
import { createSessionParamRouteHandler } from "./route-handler";

/** What each asset route takes beyond the prompt and model, and how the log names it. */
const ASSET_ROUTES = {
	image: { fields: IMAGE_FIELDS, label: "Image generation" },
	video: { fields: VIDEO_FIELDS, label: "Video submission" },
	speech: { fields: TTS_FIELDS, label: "Speech generation" },
	music: { fields: MUSIC_FIELDS, label: "Music generation" },
	sound: { fields: AUDIO_FIELDS, label: "Sound generation" },
	captions: { fields: STT_FIELDS, label: "Captions generation" },
} satisfies Record<
	AssetConnectorType,
	{ fields: z.ZodRawShape; label: string }
>;

const assetRouteHandler = <TPicked extends ModelRef>(
	family: RouteFamily<TPicked>,
	type: AssetConnectorType,
) => {
	const { fields, label } = ASSET_ROUTES[type];
	return family.createHandler({
		schema: bodySchema(family.model(type), {
			...fields,
			element: JobElementSchema.optional(),
		}).refine(({ element, projectId }) => !element || projectId, {
			error: "element needs a projectId",
		}),
		label,
		handle: withOwnedProject(async ({ user, input }) => {
			const { projectId, element, ...request } = input;
			const live =
				element &&
				projectId &&
				(await findLiveElementJob({
					userId: user.id,
					projectId,
					connectorType: type,
					request,
					element,
				}));
			if (live)
				return NextResponse.json<JobSubmission>({
					jobId: live.id,
					status: "pending",
				});
			const { id } = await createJob({
				userId: user.id,
				projectId,
				connectorType: type,
				request,
				element,
			});
			try {
				await enqueueJob(id);
			} catch (error) {
				await updateJob(id, {
					status: "failed",
					error: `Failed to queue job: ${errorMessage(error)}`,
				});
				throw error;
			}
			return NextResponse.json<JobSubmission>({ jobId: id, status: "pending" });
		}),
	});
};

const AssetRouteParams = z.object({ type: z.enum(keysOf(ASSET_ROUTES)) });

/** One route per family serves every asset type, named by the path. */
export const createAssetRouteHandler = <TPicked extends ModelRef>(
	family: RouteFamily<TPicked>,
) => {
	const handlers = fromKeys(keysOf(ASSET_ROUTES), (type) =>
		assetRouteHandler(family, type),
	);
	return async (
		request: NextRequest,
		context: { params: Promise<unknown> },
	) => {
		const parsed = AssetRouteParams.safeParse(await context.params);
		return parsed.success ? handlers[parsed.data.type](request) : notFound();
	};
};

const JobRouteParams = z.object({ jobId: rowId });

export const jobCancelHandler = createSessionParamRouteHandler({
	schema: JobRouteParams,
	label: "Job cancel",
	handle: async ({ user, params }) =>
		(await cancelJob(params.jobId, user.id))
			? new NextResponse(null, { status: 204 })
			: notFound(),
});

export const jobPollHandler = createSessionParamRouteHandler({
	schema: JobRouteParams,
	label: "Job poll",
	handle: async ({ user, params }) => {
		const found = await getJob(params.jobId, user.id);
		if (!found) return notFound();
		const job = await failIfExpired(found);
		return NextResponse.json<JobPoll>({
			jobId: job.id,
			status: job.status,
			result: job.result,
			error: job.error,
			costUsd: job.cost_usd,
		});
	},
});
