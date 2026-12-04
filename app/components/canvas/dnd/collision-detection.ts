import {
	closestCorners,
	pointerWithin,
	type CollisionDetection,
	type DroppableContainer,
} from "@dnd-kit/core";

const isScene = ({ data }: Pick<DroppableContainer, "data">) =>
	data.current?.type === "scene";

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
