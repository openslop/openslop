// @vitest-environment happy-dom

import { afterEach, describe, expect, it, vi } from "vitest";
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { TooltipProvider } from "@/components/ui/tooltip";
import type { SloppyMessage } from "@/lib/agent/types";
import { NewChatButton } from "../sloppy-panel";

const sloppy = vi.hoisted(() => ({
	messages: [] as SloppyMessage[],
	loading: false,
	newConversation: vi.fn(),
}));

vi.mock("../sloppy-provider", () => ({
	useSloppyMessages: () => sloppy.messages,
	useSloppy: () => sloppy,
}));

const asked: SloppyMessage = {
	id: "m1",
	role: "user",
	parts: [{ type: "text", text: "make it shorter" }],
};

const container = document.body.appendChild(document.createElement("div"));
let root: Root | undefined;

afterEach(() => {
	act(() => root?.unmount());
	container.replaceChildren();
});

function renderButton({
	messages,
	loading,
}: {
	messages: SloppyMessage[];
	loading: boolean;
}) {
	Object.assign(sloppy, { messages, loading });
	root = createRoot(container);
	act(() =>
		root?.render(
			<TooltipProvider>
				<NewChatButton />
			</TooltipProvider>,
		),
	);
	const button = container.querySelector<HTMLButtonElement>(
		'button[aria-label="New chat"]',
	);
	if (!button) throw new Error("No New chat button");
	return button;
}

describe("NewChatButton", () => {
	it("starts over from a chat with messages", () => {
		const button = renderButton({ messages: [asked], loading: false });

		expect(button.getAttribute("aria-disabled")).toBeNull();
		act(() => button.click());
		expect(sloppy.newConversation).toHaveBeenCalledTimes(1);
	});

	it.each([
		["while Sloppy is working", [asked], true],
		["on a chat that is already empty", [], false],
	] as const)("stays reachable but does nothing %s", (_, messages, loading) => {
		const button = renderButton({ messages: [...messages], loading });

		expect(button.getAttribute("aria-disabled")).toBe("true");
		act(() => button.click());
		expect(sloppy.newConversation).not.toHaveBeenCalled();
	});
});
