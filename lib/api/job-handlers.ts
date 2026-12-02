import type { VendorParams } from "@/lib/connectors/models";
import type { ModelRef } from "@/lib/connectors/types";
import type { AssetProvider } from "@/lib/providers/base";
import {
	jobVendorParams,
	providerForJob,
	type JobHandler,
} from "./handlers/base";
import { videoHandler } from "./handlers/video";
import type { JobConnectorType } from "./jobs";

function assetHandler(
	type: Exclude<JobConnectorType, "video">,
): JobHandler<ModelRef> {
	return {
		process: async (job) => {
			// Each vendor types its own params; the route already validated this request for its type.
			const provider: AssetProvider<VendorParams<ModelRef>> =
				await providerForJob(type, job);
			const { output, costUsd } = await provider.generate(jobVendorParams(job));
			return { kind: "completed", result: output, costUsd };
		},
	};
}

const HANDLERS: Record<JobConnectorType, JobHandler> = {
	image: assetHandler("image"),
	music: assetHandler("music"),
	sfx: assetHandler("sfx"),
	stt: assetHandler("stt"),
	tts: assetHandler("tts"),
	video: videoHandler,
};

export const getJobHandler = (type: JobConnectorType): JobHandler =>
	HANDLERS[type];
