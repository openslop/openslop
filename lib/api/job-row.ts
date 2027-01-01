import { z } from "zod";
import { BundleResponseSchema } from "./asset-bundle";
import { CONNECTOR_TYPES } from "@/lib/connectors/types";
import { modelRefSchema } from "@/lib/connectors/models";
import { JOB_STATUSES } from "@/lib/gateway/base";

export const JobRowSchema = z.object({
	id: z.string(),
	user_id: z.string(),
	project_id: z.string().nullable(),
	connector_type: z.enum(CONNECTOR_TYPES),
	status: z.enum(JOB_STATUSES),
	request: modelRefSchema.loose(),
	result: BundleResponseSchema.nullable(),
	metadata: z.record(z.string(), z.unknown()),
	error: z.string().nullable(),
	cost_usd: z.number().nullable(),
	created_at: z.string(),
	updated_at: z.string(),
});
