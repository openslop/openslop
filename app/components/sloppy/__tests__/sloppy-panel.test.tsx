// @vitest-environment happy-dom

import { act, type ReactNode } from "react";
import { createRoot, type Root } from "react-dom/client";
import type { TextUIPart } from "ai";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { click } from "@/app/components/canvas/__tests__/_mount";
import { TooltipProvider } from "@/components/ui/tooltip";
import type { SloppyMessage } from "@/lib/agent/types";
import { NewChatButton, SloppyPanel } from "../sloppy-panel";

const sloppy = vi.hoisted(() => ({
	messages: [] as SloppyMessage[],
	loading: false,
	queued: [] as TextUIPart[],
	unqueue: vi.fn(),
	newConversation: vi.fn(),
	conversationId: "c1",
}));

vi.mock("../sloppy-provider", () => ({
	useSloppyMessages: () => sloppy.messages,
	useSloppy: () => sloppy,
}));

const asked: SloppyMessage = {
	id: "m1",
	role: "user",
	parts: [{ type: "text", text: "write a script" }],
};
const cat: TextUIPart = { type: "text", text: "add a cat" };
const dog: TextUIPart = { type: "text", text: "add a dog" };

const container = document.body.appendChild(document.createElement("div"));
let root: Root;

beforeEach(() => {
	root = createRoot(container);
});

afterEach(() => act(() => root.unmount()));

const render = (ui: ReactNode, state: Partial<typeof sloppy>) => {
	Object.assign(sloppy, state);
	act(() => root.render(<TooltipProvider>{ui}</TooltipProvider>));
};

const bubbles = () =>
	[...container.querySelectorAll("li p")].map((bubble) => bubble.textContent);

it("ends the chat with what is queued, each with a way to remove it", async () => {
	render(<SloppyPanel />, {
		messages: [asked],
		loading: true,
		queued: [cat, dog],
	});
	expect(bubbles()).toEqual(["write a script", "add a cat", "add a dog"]);

	await click('li:last-child button[aria-label="Remove from queue"]');

	expect(sloppy.unqueue).toHaveBeenCalledWith(dog);
});

describe("NewChatButton", () => {
	const newChat = () =>
		container.querySelector('button[aria-label="New chat"]');

	it("starts over from a chat with messages", async () => {
		render(<NewChatButton />, { messages: [asked], loading: false });

		expect(newChat()?.getAttribute("aria-disabled")).toBeNull();
		await click('button[aria-label="New chat"]');
		expect(sloppy.newConversation).toHaveBeenCalledTimes(1);
	});

	it.each([
		["while Sloppy is working", [asked], true],
		["on a chat that is already empty", [], false],
	])("stays reachable but does nothing %s", async (_, messages, loading) => {
		render(<NewChatButton />, { messages, loading });

		expect(newChat()?.getAttribute("aria-disabled")).toBe("true");
		await click('button[aria-label="New chat"]');
		expect(sloppy.newConversation).not.toHaveBeenCalled();
	});
});
