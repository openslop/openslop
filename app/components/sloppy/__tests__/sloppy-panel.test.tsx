// @vitest-environment happy-dom

import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import type { TextUIPart } from "ai";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { click } from "@/app/components/canvas/__tests__/_mount";
import { TooltipProvider } from "@/components/ui/tooltip";
import type { SloppyMessage } from "@/lib/agent/types";
import { SloppyPanel } from "../sloppy-panel";

const cat: TextUIPart = { type: "text", text: "add a cat" };
const dog: TextUIPart = { type: "text", text: "add a dog" };
const unqueue = vi.fn();
const messages: SloppyMessage[] = [
	{ id: "m1", role: "user", parts: [{ type: "text", text: "write a script" }] },
];

vi.mock("../sloppy-provider", () => ({
	useSloppy: () => ({ loading: true, queued: [cat, dog], unqueue }),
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

it("shows Sloppy working before any of its reply arrives", () => {
	expect(container.querySelector("ol button[aria-expanded]")).not.toBeNull();
});

it("ends the chat with what is queued, each with a way to remove it", async () => {
	expect(bubbles()).toEqual(["write a script", "add a cat", "add a dog"]);

	await click('li:last-child button[aria-label="Remove from queue"]');

	expect(unqueue).toHaveBeenCalledWith(dog);
});
