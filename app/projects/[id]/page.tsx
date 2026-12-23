import { notFound, redirect } from "next/navigation";
import { loadTranscript } from "@/lib/api/conversations";
import { listProviderKeys } from "@/lib/api/provider-keys";
import { loadElementJobs } from "@/lib/api/jobs";
import { rowId } from "@/lib/api/request-schema-fields";
import { ProjectRowSchema } from "@/lib/project/api";
import {
	SAVED_PROJECT_COLUMNS,
	parseSavedProject,
} from "@/lib/project/saved-project";
import { createClient } from "@/lib/supabase/server";
import { selectColumns } from "@/lib/supabase/select-columns";
import { AccountSchema } from "@/lib/user/account";
import { AccountStoreProvider } from "@/lib/user/account-store-provider";
import ProjectEditor from "./project-editor";

const SavedAtSchema = ProjectRowSchema.pick({ updated_at: true });

export default async function ProjectPage({
	params,
}: {
	params: Promise<{ id: string }>;
}) {
	const { id } = await params;
	if (!rowId.safeParse(id).success) notFound();

	const supabase = await createClient();
	// Safe to run concurrently: row access is enforced by RLS, not by this user read.
	const [
		{
			data: { user },
		},
		{ data: project, error },
	] = await Promise.all([
		supabase.auth.getUser(),
		supabase
			.from("projects")
			.select(`${SAVED_PROJECT_COLUMNS}, ${selectColumns(SavedAtSchema)}`)
			.eq("id", id)
			.maybeSingle(),
	]);

	if (!user) redirect("/");
	if (error) throw error;
	if (!project) notFound();
	const { updated_at: savedAt } = SavedAtSchema.parse(project);
	const elementJobs = await loadElementJobs(id, savedAt);

	const [providerKeys, transcript] = await Promise.all([
		listProviderKeys(user.id),
		loadTranscript(id, user.id),
	]);

	return (
		<AccountStoreProvider
			key={id}
			account={{ ...AccountSchema.parse(user), providerKeys }}
		>
			<ProjectEditor
				projectId={id}
				elementJobs={elementJobs}
				initial={parseSavedProject(project)}
				initialTranscript={transcript}
			/>
		</AccountStoreProvider>
	);
}
