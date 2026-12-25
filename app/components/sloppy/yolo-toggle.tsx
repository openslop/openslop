"use client";

import { Button } from "@/components/ui/button";
import { BoltFilled, BoltOff } from "@/components/ui/icon";
import { keepFocus } from "@/components/ui/keep-focus";
import { useProject } from "@/lib/project/use-project";

export function YoloToggle() {
	const yoloMode = useProject((state) => state.yoloMode);
	const setYoloMode = useProject((state) => state.setYoloMode);
	return (
		<Button
			type="button"
			variant="turbo"
			size="icon-md"
			tooltip="YOLO mode: automatically generate everything"
			aria-label="YOLO mode"
			aria-pressed={yoloMode}
			onMouseDown={keepFocus}
			onClick={() => setYoloMode(!yoloMode)}
		>
			{yoloMode ? <BoltFilled /> : <BoltOff />}
		</Button>
	);
}
