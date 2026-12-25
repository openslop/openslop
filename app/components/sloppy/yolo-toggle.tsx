"use client";

import { BoltFilled, BoltOff } from "@/components/ui/icon";
import { TooltipIconButton } from "@/components/ui/icon-button";
import { keepFocus } from "@/components/ui/keep-focus";
import { useProject } from "@/lib/project/use-project";

export function YoloToggle() {
	const yoloMode = useProject((state) => state.yoloMode);
	const setYoloMode = useProject((state) => state.setYoloMode);
	return (
		<TooltipIconButton
			variant="turbo"
			label="YOLO mode: automatically generate everything"
			ariaLabel="YOLO mode"
			aria-pressed={yoloMode}
			onMouseDown={keepFocus}
			onClick={() => setYoloMode(!yoloMode)}
		>
			{yoloMode ? <BoltFilled /> : <BoltOff />}
		</TooltipIconButton>
	);
}
