"use client";

import { memo, type ReactNode } from "react";
import { getAspectRatioValue } from "@/lib/project/aspect-ratio";
import { useVideoSetting } from "@/lib/project/use-video-setting";
import { SIDE_PLAYER_DEFAULT_WIDTH } from "./dock-layout";
import { ResizeHandle } from "@/app/components/resize/resize-handle";
import { useResize } from "@/app/components/resize/use-resize";
import { PreviewPanel } from "./preview-panel";

const TOP_PLAYER_DEFAULT_HEIGHT = 300;
/** Width always left for the rail and the canvas next to the side player, so cards don't get squeezed. */
const CANVAS_MIN_WIDTH = 480;

function FitToAspectRatio({ children }: { children: ReactNode }) {
	const ratio = getAspectRatioValue(useVideoSetting("aspectRatio"));
	return (
		<div className="@container-size flex h-full w-full items-center justify-center">
			<div
				style={{
					width: `min(100cqw, calc(100cqh * ${ratio}))`,
					height: `min(100cqh, calc(100cqw / ${ratio}))`,
				}}
			>
				{children}
			</div>
		</div>
	);
}

function TopPlayerPanelComponent() {
	const { size, handleProps, resizing } = useResize({
		axis: "vertical",
		handleEdge: "end",
		defaultSize: TOP_PLAYER_DEFAULT_HEIGHT,
		minSize: 150,
		maxViewportFraction: 0.6,
	});

	return (
		<div className="shrink-0 max-sm:max-h-1/4" style={{ height: size }}>
			<div className="relative mx-auto h-[calc(100%-0.5rem)] max-w-6xl p-1">
				<FitToAspectRatio>
					<PreviewPanel />
				</FitToAspectRatio>
			</div>
			<ResizeHandle
				axis="vertical"
				label="Resize player"
				resizing={resizing}
				handleProps={handleProps}
			/>
		</div>
	);
}

function SidePlayerPanelComponent() {
	const { size, handleProps, resizing } = useResize({
		axis: "horizontal",
		handleEdge: "start",
		defaultSize: SIDE_PLAYER_DEFAULT_WIDTH,
		minSize: 250,
		maxViewportFraction: 0.75,
		keepFree: CANVAS_MIN_WIDTH,
	});

	return (
		<div className="flex shrink-0" style={{ width: size }}>
			<ResizeHandle
				axis="horizontal"
				label="Resize player"
				resizing={resizing}
				handleProps={handleProps}
			/>
			<div className="flex flex-1 flex-col justify-center overflow-hidden p-2">
				<FitToAspectRatio>
					<PreviewPanel />
				</FitToAspectRatio>
			</div>
		</div>
	);
}

export const TopPlayerPanel = memo(TopPlayerPanelComponent);
export const SidePlayerPanel = memo(SidePlayerPanelComponent);
