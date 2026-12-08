import { Rail } from "@/app/components/canvas/panel/rail";
import {
	DOCK_DEFAULT_HEIGHT,
	LANE_HEIGHT,
	RULER_HEIGHT,
	RULER_LABEL_OFFSET,
	SIDE_PLAYER_DEFAULT_WIDTH,
} from "@/app/components/player/dock-layout";
import { DotGrid } from "@/components/ui/dot-grid";
import { Skeleton } from "@/components/ui/skeleton";

const SCENES = [3, 2, 4];

const LANES: { height: string; clips: [start: number, width: number][] }[] = [
	{
		height: LANE_HEIGHT.visual,
		clips: [
			[0, 0.34],
			[0.35, 0.28],
			[0.64, 0.36],
		],
	},
	{
		height: LANE_HEIGHT.audio,
		clips: [
			[0, 0.61],
			[0.62, 0.38],
		],
	},
	{
		height: LANE_HEIGHT.audio,
		clips: [
			[0.06, 0.22],
			[0.4, 0.16],
			[0.71, 0.24],
		],
	},
	{ height: LANE_HEIGHT.audio, clips: [[0, 1]] },
];

function TimelineSkeleton() {
	return (
		<div className="flex min-h-0 flex-1 overflow-hidden">
			<div className="flex min-w-0 flex-1 flex-col">
				<div className={`relative shrink-0 ${RULER_HEIGHT}`}>
					{[0, 0.2, 0.4, 0.6, 0.8].map((at) => (
						<Skeleton
							key={at}
							className={`absolute h-2 w-8 rounded-xs ${RULER_LABEL_OFFSET}`}
							style={{ left: `${at * 100}%` }}
						/>
					))}
				</div>
				{LANES.map(({ height, clips }, lane) => (
					<div
						key={lane}
						className={`relative shrink-0 border-b border-border/50 ${height}`}
					>
						{clips.map(([start, width]) => (
							<Skeleton
								key={start}
								className="absolute inset-y-0.5 h-auto rounded-sm"
								style={{ left: `${start * 100}%`, width: `${width * 100}%` }}
							/>
						))}
					</div>
				))}
			</div>
		</div>
	);
}

function RailItemSkeleton() {
	return (
		<div className="flex w-full flex-col items-center gap-1 px-2 py-2.5">
			<Skeleton className="h-5 w-5 rounded-md" />
			<Skeleton className="hidden h-2 w-8 rounded lg:block" />
		</div>
	);
}

function CardSkeleton() {
	return (
		<div className="flex h-29 items-center gap-2 rounded-md border border-border p-2">
			<Skeleton className="aspect-video w-44 shrink-0 rounded-sm" />
			<div className="flex h-full min-w-0 flex-1 flex-col gap-1">
				<Skeleton className="h-7 w-32 rounded-md" />
				<Skeleton className="flex-1 rounded-md" />
			</div>
		</div>
	);
}

function SceneSkeleton({
	elements,
	first,
}: {
	elements: number;
	first?: boolean;
}) {
	return (
		<div className={first ? "" : "mt-3 border-t border-border pt-3"}>
			<Skeleton className="mb-2 h-3 w-16 rounded" />
			<div className="flex flex-col gap-1.5">
				{Array.from({ length: elements }).map((_, i) => (
					<CardSkeleton key={i} />
				))}
			</div>
		</div>
	);
}

export default function Loading() {
	return (
		<div className="relative flex h-screen w-full flex-col overflow-hidden text-foreground">
			<DotGrid />

			{/* Toolbar */}
			<div className="z-40 grid w-full shrink-0 grid-cols-[minmax(max-content,1fr)_minmax(0,auto)_minmax(max-content,1fr)] items-center justify-items-start gap-3 py-3 pr-4 pl-0">
				<div className="flex w-14 shrink-0 justify-center pl-1 lg:w-[72px]">
					<Skeleton className="size-8 shrink-0 rounded-full" />
				</div>
				<Skeleton className="h-6 w-56 max-w-full min-w-0 rounded-md" />
				<div className="flex items-center justify-end gap-2 justify-self-end">
					<Skeleton className="h-8 w-20 rounded-lg" />
					<Skeleton className="h-8 w-28 rounded-md" />
					<Skeleton className="h-8 w-20 rounded-md" />
				</div>
			</div>

			{/* Left rail + canvas card */}
			<div className="flex min-h-0 flex-1 overflow-hidden">
				<Rail home={<RailItemSkeleton />} Item={RailItemSkeleton} />

				<div className="relative mr-2 mb-2 flex min-h-0 flex-1 flex-col overflow-hidden rounded-xl bg-element-card shadow-elevation-5">
					<div className="flex min-h-0 flex-1 overflow-hidden">
						{/* Scene list */}
						<div className="flex-1 overflow-y-auto scrollbar-gutter-stable">
							<div className="mx-auto max-w-6xl py-4 pr-0.5 pl-4">
								<div className="mb-3 flex h-8 items-center">
									<Skeleton className="h-7 w-48 rounded-md" />
								</div>
								<div className="flex flex-col">
									{SCENES.map((elements, i) => (
										<SceneSkeleton
											key={i}
											elements={elements}
											first={i === 0}
										/>
									))}
								</div>
							</div>
						</div>

						{/* Side player panel */}
						<div
							className="hidden w-[42%] shrink-0 flex-col justify-center border-l border-border p-4 lg:flex"
							style={{ maxWidth: SIDE_PLAYER_DEFAULT_WIDTH }}
						>
							<Skeleton className="aspect-video w-full rounded-lg" />
						</div>
					</div>

					{/* Transport bar and the timeline below it */}
					<div
						className="flex shrink-0 flex-col overflow-hidden"
						style={{ height: DOCK_DEFAULT_HEIGHT }}
					>
						<div className="h-2 shrink-0" />
						<div className="flex w-full shrink-0 flex-col gap-1.5 border-t border-border px-4 py-2">
							<Skeleton className="h-3 w-full rounded-full" />
							<div className="flex items-center gap-2">
								<div className="flex flex-1 items-center">
									<Skeleton className="h-4 w-20 rounded" />
								</div>
								<div className="flex items-center gap-1">
									<Skeleton className="h-7 w-7 rounded-md" />
									<Skeleton className="h-7 w-7 rounded-md" />
									<Skeleton className="h-7 w-7 rounded-md" />
								</div>
								<div className="flex flex-1 items-center justify-end gap-1.5">
									<Skeleton className="h-7 w-7 rounded-md" />
									<Skeleton className="h-7 w-7 rounded-md" />
								</div>
							</div>
						</div>
						<TimelineSkeleton />
					</div>
				</div>
			</div>
		</div>
	);
}
