"use client";

import { Lightning, LightningFilled } from "@/components/ui/icon";
import { TooltipIconButton } from "@/components/ui/icon-button";
import { keepFocus } from "@/components/ui/keep-focus";
import { useProject } from "@/lib/project/use-project";

export function YoloToggle() {
	const yoloMode = useProject((state) => state.yoloMode);
	const setYoloMode = useProject((state) => state.setYoloMode);
	return (
		<TooltipIconButton
			label={
				yoloMode
					? "YOLO mode is on: Sloppy generates without asking"
					: "YOLO mode: let Sloppy generate without asking"
			}
			ariaLabel="YOLO mode"
			aria-pressed={yoloMode}
			onMouseDown={keepFocus}
			onClick={() => setYoloMode(!yoloMode)}
		>
			{yoloMode ? <LightningFilled /> : <Lightning />}
		</TooltipIconButton>
	);
}
