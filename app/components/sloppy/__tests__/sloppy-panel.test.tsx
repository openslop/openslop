// @vitest-environment happy-dom

import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import type { TextUIPart } from "ai";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { createStore } from "zustand/vanilla";
import { TooltipProvider } from "@/components/ui/tooltip";
import type { SloppyMessage } from "@/lib/agent/types";
import { SloppyPanel } from "../sloppy-panel";

const queue = createStore<TextUIPart[]>(() => []);
const messages: SloppyMessage[] = [
	{ id: "m1", role: "user", parts: [{ type: "text", text: "write a script" }] },
];

vi.mock("../sloppy-provider", () => ({
	useSloppy: () => ({ loading: true, queue }),
	useSloppyMessages: () => messages,
}));

const container = document.body.appendChild(document.createElement("div"));
let root: Root;

beforeEach(() => {
	root = createRoot(container);
	act(() =>
		root.render(
			<TooltipProvider>
				<SloppyPanel />
			</TooltipProvider>,
		),
	);
});

afterEach(() => act(() => root.unmount()));

const bubbles = () =>
	[...container.querySelectorAll("li p")].map((bubble) => bubble.textContent);

it("ends the chat with what is queued, each with a way to remove it", () => {
	const cat: TextUIPart = { type: "text", text: "add a cat" };
	const dog: TextUIPart = { type: "text", text: "add a dog" };
	act(() => queue.setState([cat, dog], true));

	expect(bubbles()).toEqual(["write a script", "add a cat", "add a dog"]);

	const remove = container.querySelectorAll<HTMLButtonElement>(
		'button[aria-label="Remove from queue"]',
	);
	act(() => remove[1]?.click());

	expect(queue.getState()).toEqual([cat]);
});
