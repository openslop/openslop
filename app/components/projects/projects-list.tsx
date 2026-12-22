"use client";

import { startTransition, useOptimistic, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Plus } from "@/components/ui/icon";
import { plural } from "@/lib/format";
import { toastError } from "@/lib/toast-error";
import { createProject, deleteProject } from "@/lib/project/api";
import type { ProjectRow } from "@/lib/project/api";
import UserProfile from "@/app/components/user-profile";
import { Button } from "@/components/ui/button";
import { ConfirmDeleteDialog } from "@/components/ui/confirm-delete-dialog";
import { DotGrid } from "@/components/ui/dot-grid";
import { TooltipProvider } from "@/components/ui/tooltip";
import { ProjectCard } from "./project-card";

const withoutProject = (list: ProjectRow[], id: string) =>
	list.filter((project) => project.id !== id);

export default function ProjectsList({
	initialProjects,
}: {
	initialProjects: ProjectRow[];
}) {
	const [projects, setProjects] = useState(initialProjects);
	const [visibleProjects, hideProject] = useOptimistic(
		projects,
		withoutProject,
	);
	const [deleting, setDeleting] = useState<ProjectRow>();
	const [creating, startCreating] = useTransition();
	const router = useRouter();

	const handleCreate = () => {
		startCreating(async () => {
			try {
				const project = await createProject();
				router.push(`/projects/${project.id}`);
			} catch (cause) {
				toastError(cause, "Could not create project");
			}
		});
	};

	const handleDelete = (id: string) => {
		startTransition(async () => {
			hideProject(id);
			try {
				await deleteProject(id);
				setProjects((list) => withoutProject(list, id));
			} catch (cause) {
				toastError(cause, "Could not delete project");
			}
		});
	};

	return (
		<TooltipProvider>
			<div className="relative min-h-screen bg-background text-foreground">
				<DotGrid placement="container" />
				<div className="relative z-10 flex items-center px-5 py-4">
					<UserProfile />
				</div>
				<div className="relative z-10 mx-auto max-w-7xl px-6 pt-4 pb-16">
					<header className="mb-10 flex items-end justify-between">
						<div>
							<h1 className="text-heading-lg font-semibold tracking-tight">
								My Slop
							</h1>
							<p className="mt-1 text-body text-muted-foreground">
								{visibleProjects.length === 0
									? "No projects yet — start your first slop."
									: `${visibleProjects.length} ${plural(visibleProjects.length, "project")}`}
							</p>
						</div>
						<Button type="button" onClick={handleCreate} disabled={creating}>
							<Plus />
							New slop
						</Button>
					</header>

					<ul className="grid grid-cols-2 gap-x-4 gap-y-7 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6">
						{visibleProjects.map((project) => (
							<ProjectCard
								key={project.id}
								project={project}
								onDelete={() => setDeleting(project)}
							/>
						))}
					</ul>
				</div>
			</div>
			<ConfirmDeleteDialog
				target={deleting}
				onClose={() => setDeleting(undefined)}
				title={(project) => `Delete ${project.name}?`}
				description="This permanently deletes the project and everything generated in it. It can't be undone."
				actionLabel="Delete project"
				onConfirm={(project) => handleDelete(project.id)}
			/>
		</TooltipProvider>
	);
}
