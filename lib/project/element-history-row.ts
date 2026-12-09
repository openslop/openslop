import { v5 as uuidv5 } from "uuid";
import { versionKey, type CommittedVersion } from "@/lib/generation/versions";

export const ELEMENT_HISTORY_TABLE = "element_history";

/** Changing this re-keys every row, so it is fixed for the table's lifetime. */
const ROW_ID_NAMESPACE = "5673ca03-e04d-4279-b92d-df493e2b9150";

/**
 * A version's row is identified by what made it and what it made, so the
 * browser and the job worker recording the same version land on the same row.
 */
const versionRowId = (projectId: string, version: CommittedVersion): string =>
	uuidv5(
		[projectId, version.elementId, versionKey(version)].join("\u0000"),
		ROW_ID_NAMESPACE,
	);

export const toRow = (projectId: string, version: CommittedVersion) => ({
	id: versionRowId(projectId, version),
	project_id: projectId,
	element_id: version.elementId,
	connector_type: version.connectorType,
	element_type: version.elementType,
	inputs: version.inputs,
	result: version.result,
	pinned: version.pinned,
});
