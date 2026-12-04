import type { Active, ClientRect, DroppableContainer } from "@dnd-kit/core";
import { expect, it } from "vitest";
import type { SortableData } from "@/lib/canvas/drag-ops";
import { canvasCollisionDetection } from "../dnd/collision-detection";

const rect = (top: number, height: number): ClientRect => ({
	top,
	bottom: top + height,
	left: 0,
	right: 300,
	width: 300,
	height,
});

type SortableType = SortableData["type"];

const dragged = (id: string, type: SortableType): Active => ({
	id,
	data: { current: { type, sceneId: "scene-1" } },
	rect: { current: { initial: null, translated: null } },
});

const droppable = (id: string, type: SortableType): DroppableContainer => ({
	id,
	key: id,
	disabled: false,
	node: { current: null },
	rect: { current: null },
	data: { current: { type, sceneId: "scene-2" } },
});

const sceneTwo = rect(100, 200);
const cardTwo = rect(150, 50);

const collide = (active: Active) =>
	canvasCollisionDetection({
		active,
		collisionRect: rect(0, 100),
		droppableRects: new Map([
			["scene-2", sceneTwo],
			["card-2", cardTwo],
		]),
		droppableContainers: [
			droppable("scene-2", "scene"),
			droppable("card-2", "content"),
		],
		pointerCoordinates: { x: 150, y: 175 },
	}).map(({ id }) => id);

it("lets a scene drag land only on scenes", () => {
	expect(collide(dragged("scene-1", "scene"))).toEqual(["scene-2"]);
});

it("lets a card drag land on the card under the pointer first", () => {
	expect(collide(dragged("card-1", "content"))).toEqual(["card-2", "scene-2"]);
});
