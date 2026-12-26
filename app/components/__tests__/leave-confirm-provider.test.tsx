// @vitest-environment happy-dom

import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { click, clickButton } from "../canvas/__tests__/_mount";
import { LeaveConfirmProvider, useLeaveLink } from "../leave-confirm-provider";

const state = vi.hoisted(() => ({ generating: false, push: vi.fn() }));

vi.mock("@/lib/generation/generation-queue-provider", () => ({
	useGenerationQueue: () => ({ isBusy: () => state.generating }),
}));
vi.mock("next/navigation", () => ({
	useRouter: () => ({ push: state.push }),
}));

const navigate = vi.fn<(prevented: boolean) => void>();

function Exit() {
	const leaveLink = useLeaveLink();
	return (
		<button
			id="exit"
			type="button"
			onClick={(event) => {
				leaveLink("/").onNavigate?.(event);
				navigate(event.defaultPrevented);
			}}
		/>
	);
}

const container = document.body.appendChild(document.createElement("div"));
let root: Root;

const dialog = () => document.querySelector("[role=alertdialog]");

const leaveWhile = async (generating: boolean) => {
	state.generating = generating;
	await click("#exit");
};

beforeEach(() => {
	root = createRoot(container);
	act(() =>
		root.render(
			<LeaveConfirmProvider>
				<Exit />
			</LeaveConfirmProvider>,
		),
	);
});

afterEach(() => act(() => root.unmount()));

describe("LeaveConfirmProvider", () => {
	it("lets a link navigate when nothing is generating", async () => {
		await leaveWhile(false);

		expect(navigate).toHaveBeenCalledExactlyOnceWith(false);
		expect(dialog()).toBeNull();
	});

	it("holds the link while generating and stays when cancelled", async () => {
		await leaveWhile(true);
		expect(navigate).toHaveBeenCalledExactlyOnceWith(true);

		await clickButton("Cancel", "[role=alertdialog]");

		expect(dialog()).toBeNull();
		expect(state.push).not.toHaveBeenCalled();
	});

	it("goes where the link pointed once confirmed", async () => {
		await leaveWhile(true);

		await clickButton("Leave", "[role=alertdialog]");

		expect(state.push).toHaveBeenCalledExactlyOnceWith("/");
	});
});
