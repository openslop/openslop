"use client";

import { Fragment, memo, type ReactNode } from "react";
import {
	FolderOpen,
	FolderOpenFill,
	History,
	Home,
	Info,
	InfoFill,
	Layout,
	type IconComponent,
	SlidersAlt,
	SlidersAltFill,
	Sparkles,
	SparklesFill,
	StockAlt,
	StockAltFill,
	InsertElement,
	InsertElementFill,
	Robot,
	RobotFill,
	TextBox,
	TextBoxFill,
	X,
} from "@/components/ui/icon";
import { TooltipIconButton } from "@/components/ui/icon-button";
import { Separator } from "@/components/ui/separator";
import { cn } from "@/lib/utils";
import { SloppyComposer } from "@/app/components/sloppy/sloppy-composer";
import {
	NewChatButton,
	SloppyPanel,
} from "@/app/components/sloppy/sloppy-panel";
import { useEditorPanel } from "./editor-panel-context";
import {
	PINNED_PANEL_KEYS,
	RAIL_PANEL_GROUPS,
	type PanelKey,
} from "./panel-keys";
import { ResizeHandle } from "@/app/components/resize/resize-handle";
import { useResize } from "@/app/components/resize/use-resize";
import { LeaveLink } from "@/app/components/leave-link";
import { MediaPanel } from "../media/media-panel";
import { AssetsPanel } from "./assets-panel";
import { CanvasHistoryPanel } from "./canvas-history-panel";
import { ModelsPanel } from "./models-panel";
import { ProjectPanel } from "./project-panel";
import { CaptionsPanel } from "./captions-panel";
import { EffectsPanel } from "./effects-panel";
import { LayoutPanel } from "./layout-panel";
import { PropertiesPanel } from "./properties-panel";

type PanelEntry = {
	label: string;
	icon: IconComponent;
	iconActive: IconComponent;
	Panel: () => React.ReactNode;
	Footer?: () => React.ReactNode;
	Actions?: () => React.ReactNode;
};

const PANELS: Record<PanelKey, PanelEntry> = {
	assets: {
		label: "Assets",
		icon: FolderOpen,
		iconActive: FolderOpenFill,
		Panel: AssetsPanel,
	},
	media: {
		label: "Media",
		icon: StockAlt,
		iconActive: StockAltFill,
		Panel: MediaPanel,
	},
	project: {
		label: "Project",
		icon: Info,
		iconActive: InfoFill,
		Panel: ProjectPanel,
	},
	layout: {
		label: "Layout",
		icon: Layout,
		iconActive: Layout,
		Panel: LayoutPanel,
	},
	captions: {
		label: "Captions",
		icon: TextBox,
		iconActive: TextBoxFill,
		Panel: CaptionsPanel,
	},
	properties: {
		label: "Properties",
		icon: SlidersAlt,
		iconActive: SlidersAltFill,
		Panel: PropertiesPanel,
	},
	effects: {
		label: "Effects",
		icon: Sparkles,
		iconActive: SparklesFill,
		Panel: EffectsPanel,
	},
	models: {
		label: "Models",
		icon: InsertElement,
		iconActive: InsertElementFill,
		Panel: ModelsPanel,
	},
	history: {
		label: "History",
		icon: History,
		iconActive: History,
		Panel: CanvasHistoryPanel,
	},
	sloppy: {
		label: "Sloppy",
		icon: Robot,
		iconActive: RobotFill,
		Panel: SloppyPanel,
		Footer: SloppyComposer,
		Actions: NewChatButton,
	},
};

function RailItem({
	icon: Icon,
	label,
	notice,
	selected = false,
	href,
	onClick,
}: {
	icon: IconComponent;
	label: string;
	notice?: string;
	selected?: boolean;
	href?: string;
	onClick?: () => void;
}) {
	const name = notice ? `${label}, ${notice}` : label;
	const className = cn(
		"flex w-full flex-col items-center gap-1 rounded-xl px-2 py-2.5 text-center text-label-xs font-medium transition-colors focus-ring focus-visible:ring-inset",
		selected
			? "bg-secondary font-semibold text-panel-label"
			: "text-muted-foreground hover:bg-secondary/60 hover:text-foreground",
	);
	const body = (
		<>
			<span className="relative flex">
				<Icon />
				{notice && (
					<span
						aria-hidden
						className="absolute -top-0.5 -left-0.5 size-2 rounded-full bg-primary ring-2 ring-background"
					/>
				)}
			</span>
			<span className="hidden leading-tight lg:block">{label}</span>
		</>
	);
	return href ? (
		<LeaveLink href={href} className={className} aria-label={name}>
			{body}
		</LeaveLink>
	) : (
		<button
			type="button"
			onClick={onClick}
			className={className}
			aria-label={name}
			aria-pressed={selected}
		>
			{body}
		</button>
	);
}

function PanelRailItem({ panelKey }: { panelKey: PanelKey }) {
	const { active, setActive, notices } = useEditorPanel();
	const { label, icon, iconActive } = PANELS[panelKey];
	const selected = active === panelKey;
	return (
		<RailItem
			icon={selected ? iconActive : icon}
			label={label}
			notice={notices[panelKey]}
			selected={selected}
			onClick={() => setActive(selected ? null : panelKey)}
		/>
	);
}

/** Room for a panel card of about 280px, up to about twice that. */
const PANEL_WIDTH = { default: 300, min: 300, max: 490 };

function Rail() {
	return (
		<nav
			aria-label="Panels"
			className="mr-2 flex w-14 shrink-0 flex-col items-center gap-1 pt-4 pl-1 lg:w-[72px]"
		>
			<RailItem icon={Home} label="Home" href="/" />
			<div className="-mx-1.5 flex min-h-0 flex-1 flex-col items-center gap-1 self-stretch overflow-y-auto scrollbar-gutter-both">
				{RAIL_PANEL_GROUPS.map((group) => (
					<Fragment key={group.join()}>
						<Separator className="my-1" />
						{group.map((key) => (
							<PanelRailItem key={key} panelKey={key} />
						))}
					</Fragment>
				))}
			</div>
			<div className="flex w-full shrink-0 flex-col items-center gap-1 pb-3">
				<Separator className="my-1" />
				{PINNED_PANEL_KEYS.map((key) => (
					<PanelRailItem key={key} panelKey={key} />
				))}
			</div>
		</nav>
	);
}

/** The open panel at the width its handle is dragged to; a drag re-renders only this frame. */
function ResizablePanel({ children }: { children: ReactNode }) {
	const { size, handle } = useResize({
		axis: "horizontal",
		defaultSize: PANEL_WIDTH.default,
		minSize: PANEL_WIDTH.min,
		maxSize: PANEL_WIDTH.max,
		handleEdge: "end",
	});
	return (
		<>
			<div
				className="flex shrink-0 flex-col gap-3 pr-1 pb-3 text-panel-fg max-sm:flex-1"
				style={{ width: size }}
			>
				{children}
			</div>
			<ResizeHandle {...handle} label="Resize side panel" look="quiet" />
		</>
	);
}

function EditorSidebarComponent() {
	const { active, setActive } = useEditorPanel();
	const current = active ? PANELS[active] : null;

	return (
		<div
			data-panel-open={current ? "" : undefined}
			className="peer flex shrink-0 max-sm:data-panel-open:flex-1"
		>
			<Rail />

			{current && (
				<ResizablePanel>
					<div className="flex shrink-0 items-center gap-2 px-1">
						<current.iconActive size={20} className="text-panel-label" />
						<h2 className="text-body font-semibold text-panel-label">
							{current.label}
						</h2>
						<div className="ml-auto flex items-center">
							{current.Actions && <current.Actions />}
							<TooltipIconButton
								label="Close panel"
								variant="quiet"
								onClick={() => setActive(null)}
							>
								<X />
							</TooltipIconButton>
						</div>
					</div>
					<div
						key={active}
						className="flex min-h-0 flex-1 flex-col gap-3 overflow-y-auto overscroll-contain px-1 scrollbar-gutter-stable"
					>
						<current.Panel />
					</div>
					{current.Footer && (
						// The scroll inset plus globals.css's 6px scrollbar, so the footer lines up with the cards.
						<div className="pr-2.5">
							<current.Footer />
						</div>
					)}
				</ResizablePanel>
			)}
		</div>
	);
}

export const EditorSidebar = memo(EditorSidebarComponent);
