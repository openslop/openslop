import Link from "next/link";
import type { ProjectRow } from "@/lib/project/api";
import { ImageWithShimmer } from "@/lib/components/image-with-shimmer";
import { DeleteButton } from "@/components/ui/delete-button";
import { relativeTime } from "@/lib/project/relative-time";
import { isVideoThumbnailUrl } from "@/lib/project/thumbnail";
import { REVEAL_ON_HOVER } from "../canvas/elements/reveal-on-hover";

export function ProjectCard({
	project,
	onDelete,
}: {
	project: ProjectRow;
	onDelete: () => void;
}) {
	const href = `/projects/${project.id}`;

	return (
		<li className="group/project relative">
			<Link href={href} className="block rounded-lg focus-ring">
				<div
					aria-hidden
					className="relative aspect-square overflow-hidden rounded-lg bg-muted"
				>
					<ProjectThumbnail url={project.thumbnail_url} />
				</div>
				<div className="mt-2 truncate text-body font-semibold text-foreground">
					{project.name}
				</div>
				<div
					className="mt-0.5 truncate text-label text-muted-foreground"
					suppressHydrationWarning
				>
					Edited {relativeTime(project.updated_at)}
				</div>
			</Link>
			<div className={`absolute top-2 right-2 ${REVEAL_ON_HOVER.project}`}>
				<DeleteButton
					ariaLabel={`Delete ${project.name}`}
					chip
					onClick={onDelete}
				/>
			</div>
		</li>
	);
}

function ProjectThumbnail({ url }: { url: string | null }) {
	const className =
		"object-cover transition-transform duration-500 ease-out group-hover/project:scale-105";
	if (!url) {
		return (
			<div className="absolute inset-0 flex items-center justify-center text-label text-muted-foreground">
				No preview
			</div>
		);
	}
	if (isVideoThumbnailUrl(url)) {
		return (
			<video
				src={url}
				muted
				playsInline
				preload="metadata"
				className={`absolute inset-0 h-full w-full ${className}`}
			/>
		);
	}
	return (
		<ImageWithShimmer
			src={url}
			alt=""
			fill
			sizes="(min-width: 80rem) 200px, (min-width: 48rem) 25vw, 50vw"
			className={className}
		/>
	);
}
