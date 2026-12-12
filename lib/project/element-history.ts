import { z } from "zod";
import { ElementTypeSchema } from "@/lib/canvas/types";
import {
	ASSET_CONNECTOR_TYPES,
	AssetResultSchema,
} from "@/lib/connectors/types";
import type { ElementVersionStorage } from "@/lib/generation/history";
import { GenerationInputsSchema } from "@/lib/generation/inputs";
import type {
	CommittedVersion,
	ElementVersion,
} from "@/lib/generation/versions";
import { createClient } from "@/lib/supabase/client";
import { selectColumns } from "@/lib/supabase/select-columns";
import { ELEMENT_HISTORY_TABLE, toRow } from "./element-history-row";

const RowSchema = z.object({
	element_id: z.string(),
	created_at: z.string(),
	connector_type: z.enum(ASSET_CONNECTOR_TYPES),
	element_type: ElementTypeSchema,
	inputs: GenerationInputsSchema,
	result: AssetResultSchema,
	pinned: z.boolean(),
});

const toVersion = (row: z.infer<typeof RowSchema>): ElementVersion => ({
	elementId: row.element_id,
	createdAt: row.created_at,
	connectorType: row.connector_type,
	elementType: row.element_type,
	inputs: row.inputs,
	result: row.result,
	pinned: row.pinned,
});

const COLUMNS = selectColumns(RowSchema);

export function parseElementVersions(rows: unknown): ElementVersion[] {
	return z.array(RowSchema).parse(rows).map(toVersion);
}

async function fetchElementVersions(
	projectId: string,
	elementId: string,
): Promise<ElementVersion[]> {
	const { data, error } = await createClient()
		.from(ELEMENT_HISTORY_TABLE)
		.select(COLUMNS)
		.eq("project_id", projectId)
		.eq("element_id", elementId)
		// Rows from before versions recorded their element type cannot be restored
		.not("element_type", "is", null)
		.order("created_at", { ascending: true });
	if (error) throw error;
	return parseElementVersions(data);
}

/**
 * Recording a version again lands on the row it already has and keeps that
 * row's `created_at`, so the returned date is the version's first, not this run's.
 */
export async function saveElementVersion(
	projectId: string,
	version: CommittedVersion,
): Promise<ElementVersion> {
	const { data, error } = await createClient()
		.from(ELEMENT_HISTORY_TABLE)
		.upsert(toRow(projectId, version), { onConflict: "id" })
		.select(COLUMNS)
		.single();
	if (error) throw error;
	return toVersion(RowSchema.parse(data));
}

export const elementHistoryStorage = (
	projectId: string,
): ElementVersionStorage => ({
	read: (elementId) => fetchElementVersions(projectId, elementId),
	write: (version) => saveElementVersion(projectId, version),
});
