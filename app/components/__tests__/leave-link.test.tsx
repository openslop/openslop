// @vitest-environment happy-dom

import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { click, clickButton } from "../canvas/__tests__/_mount";
import { LeaveLink } from "../leave-link";

const state = vi.hoisted(() => ({ generating: false, push: vi.fn() }));

vi.mock("@/lib/generation/generation-queue-provider", () => ({
	useGenerationQueue: () => ({ isBusy: () => state.generating }),
}));
vi.mock("next/link", () => import("./_link"));
vi.mock("next/navigation", () => ({
	useRouter: () => ({ push: state.push }),
}));

const container = document.body.appendChild(document.createElement("div"));
let root: Root;

const dialog = () => document.querySelector("[role=alertdialog]");

const leaveWhile = async (generating: boolean) => {
	state.generating = generating;
	await click("a");
};

beforeEach(() => {
	root = createRoot(container);
	act(() => root.render(<LeaveLink href="/">Home</LeaveLink>));
});

afterEach(() => act(() => root.unmount()));

describe("LeaveLink", () => {
	it("navigates without asking when nothing is generating", async () => {
		await leaveWhile(false);

		expect(dialog()).toBeNull();
		expect(state.push).toHaveBeenCalledExactlyOnceWith("/");
	});

	it("asks while generating and stays when cancelled", async () => {
		await leaveWhile(true);
		expect(dialog()).not.toBeNull();

		await clickButton("Cancel", "[role=alertdialog]");

		expect(dialog()).toBeNull();
		expect(state.push).not.toHaveBeenCalled();
	});

	it("goes where the link pointed once confirmed", async () => {
		await leaveWhile(true);
		expect(state.push).not.toHaveBeenCalled();

		await clickButton("Leave", "[role=alertdialog]");

		expect(state.push).toHaveBeenCalledExactlyOnceWith("/");
	});
});
