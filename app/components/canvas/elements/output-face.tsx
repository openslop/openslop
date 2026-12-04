import type { ContentType } from "@/lib/canvas/types";
import { DragHandle } from "../dnd/sortable-actions";
import { ELEMENT_CONFIGS } from "./element-configs";
import { ElementTypeIcon } from "./element-type-icon";
import { REVEAL_ON_HOVER } from "./reveal-on-hover";

/** Laid over a card's output, in the face's `group/tile`. */
export function OutputFace({ type }: { type: ContentType }) {
	return (
		<>
			<div
				role="img"
				aria-label={ELEMENT_CONFIGS[type].label}
				className="absolute top-1 left-1 z-30 rounded-md bg-element-card"
			>
				<ElementTypeIcon type={type} iconSize="header" />
			</div>
			<div
				className={`absolute top-1/2 left-1 z-30 -translate-y-1/2 rounded-md bg-element-card ${REVEAL_ON_HOVER.tile}`}
			>
				<DragHandle />
			</div>
		</>
	);
}
