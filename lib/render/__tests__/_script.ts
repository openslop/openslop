import { element as canvasElement } from "@/lib/canvas/__tests__/_assets";
import { scene as canvasScene } from "@/lib/canvas/__tests__/_fixtures";
import type { ContentElement, ContentType } from "@/lib/canvas/types";

let nextId = 0;

export const element = (
	type: ContentType,
	text: string,
	attributes?: Record<string, string>,
) => canvasElement(`e${nextId++}`, type, text, attributes);

export const scene = (...children: ContentElement[]) =>
	canvasScene(children, `s${nextId++}`);

export const words = (count: number) => Array(count).fill("word").join(" ");
