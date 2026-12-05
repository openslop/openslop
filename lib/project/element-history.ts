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

const TABLE = "element_history";

const RowSchema = z.object({
	id: z.string(),
	element_id: z.string(),
	created_at: z.string(),
	connector_type: z.enum(ASSET_CONNECTOR_TYPES),
	element_type: ElementTypeSchema,
	inputs: GenerationInputsSchema,
	result: AssetResultSchema.nullable(),
	error: z.string().nullable(),
	pinned: z.boolean(),
});

type Row = z.infer<typeof RowSchema>;

function toVersion({ result, error, pinned, ...row }: Row): ElementVersion {
	const attempt = {
		id: row.id,
		elementId: row.element_id,
		createdAt: row.created_at,
		connectorType: row.connector_type,
		elementType: row.element_type,
		inputs: row.inputs,
	};
	if (result) return { ...attempt, state: "ready", result, pinned };
	if (error === null)
		throw new Error(`Version ${row.id} has no result or error`);
	return { ...attempt, state: "failed", error };
}

const toRow = (projectId: string, version: CommittedVersion) => ({
	id: version.id,
	project_id: projectId,
	element_id: version.elementId,
	connector_type: version.connectorType,
	element_type: version.elementType,
	inputs: version.inputs,
	result: version.state === "ready" ? version.result : null,
	error: version.state === "failed" ? version.error : null,
	pinned: version.state === "ready" && version.pinned,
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
		.from(TABLE)
		.select(COLUMNS)
		.eq("project_id", projectId)
		.eq("element_id", elementId)
		// Rows from before versions recorded their element type cannot be restored
		.not("element_type", "is", null)
		.order("created_at", { ascending: true });
	if (error) throw error;
	return parseElementVersions(data);
}

/** Recording an edited version again lands on its row and keeps that row's `created_at`. */
export async function saveElementVersion(
	projectId: string,
	version: CommittedVersion,
): Promise<ElementVersion> {
	const { data, error } = await createClient()
		.from(TABLE)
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
