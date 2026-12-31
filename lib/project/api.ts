import {
	isAuthSessionMissingError,
	type SupabaseClient,
} from "@supabase/supabase-js";
import { z } from "zod";
import { createClient } from "@/lib/supabase/client";
import { selectColumns } from "@/lib/supabase/select-columns";
import type { SavedProject } from "./saved-project";

export const ProjectRowSchema = z.object({
	id: z.string(),
	name: z.string(),
	thumbnail_url: z.string().nullable(),
	updated_at: z.string(),
});

export type ProjectRow = z.infer<typeof ProjectRowSchema>;

export const PROJECT_ROW_COLUMNS = selectColumns(ProjectRowSchema);

export type SaveProjectInput = SavedProject &
	Pick<ProjectRow, "name" | "thumbnail_url">;

export async function insertProject(
	supabase: SupabaseClient,
	userId: string,
): Promise<ProjectRow> {
	const { data, error } = await supabase
		.from("projects")
		.insert({ user_id: userId })
		.select(PROJECT_ROW_COLUMNS)
		.single();
	if (error) throw error;
	return ProjectRowSchema.parse(data);
}

export async function createProject(): Promise<ProjectRow> {
	const supabase = createClient();
	const { data, error } = await supabase.auth.getUser();
	if (isAuthSessionMissingError(error))
		throw new Error("You were signed out", { cause: error });
	if (error) throw error;
	return insertProject(supabase, data.user.id);
}

export async function deleteProject(id: string): Promise<void> {
	const supabase = createClient();
	const { data, error } = await supabase
		.from("projects")
		.delete()
		.eq("id", id)
		.select("id")
		.maybeSingle();
	if (error) throw error;
	// Row-level security turns a write it refuses into one that matches no row.
	if (!data) throw new Error("The project was deleted or you were signed out");
}

export async function saveProject(
	id: string,
	input: SaveProjectInput,
): Promise<void> {
	const supabase = createClient();
	const { data, error } = await supabase
		.from("projects")
		.update(input)
		.eq("id", id)
		.select("id")
		.maybeSingle();
	if (error) throw error;
	// Row-level security turns a write it refuses into one that matches no row.
	if (!data) throw new Error("The project was deleted or you were signed out");
}
