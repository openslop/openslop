import {
	closestCorners,
	pointerWithin,
	type CollisionDetection,
} from "@dnd-kit/core";
import { sortableData, type DragEntry } from "@/lib/canvas/drag-ops";

const isScene = (entry: DragEntry) => sortableData(entry).type === "scene";

// pointerWithin ranks the smaller card ahead of the scene around it, so a scene drag only sees scenes.
export const canvasCollisionDetection: CollisionDetection = (args) => {
	const scoped = isScene(args.active)
		? {
				...args,
				droppableContainers: args.droppableContainers.filter(isScene),
			}
		: args;
	return scoped.pointerCoordinates
		? pointerWithin(scoped)
		: closestCorners(scoped);
};
