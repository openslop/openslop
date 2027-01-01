// @vitest-environment happy-dom

import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { click, clickButton } from "@/app/components/canvas/__tests__/_mount";
import { TooltipProvider } from "@/components/ui/tooltip";
import {
	CONCURRENCY_RANGE,
	DEFAULT_CONCURRENCY_LIMITS,
} from "@/lib/generation/concurrency";
import { account } from "@/lib/user/__tests__/_account";
import { AccountStoreProvider } from "@/lib/user/account-store-provider";
import { ConcurrencyTab } from "../concurrency-tab";

const updateUser = vi.hoisted(() => vi.fn());
const toastError = vi.hoisted(() => vi.fn());

vi.mock("@/lib/supabase/client", () => ({
	createClient: () => ({ auth: { updateUser } }),
}));
vi.mock("@/lib/toast-error", () => ({ toastError }));

let root: Root;

const shown = () =>
	Object.fromEntries(
		Array.from(
			document.querySelectorAll<HTMLElement>('[role="spinbutton"]'),
		).map((value) => [
			value.getAttribute("aria-label")?.split(" at once")[0],
			value.textContent,
		]),
	);

beforeEach(() => {
	updateUser.mockResolvedValue({ error: null });
	root = createRoot(document.body.appendChild(document.createElement("div")));
	act(() =>
		root.render(
			<AccountStoreProvider
				account={{
					...account,
					concurrencyLimits: { video: CONCURRENCY_RANGE.max },
				}}
			>
				<TooltipProvider>
					<ConcurrencyTab />
				</TooltipProvider>
			</AccountStoreProvider>,
		),
	);
});

afterEach(() => {
	act(() => root.unmount());
	document.body.innerHTML = "";
});

it("lists a limit for every type the queue runs, the user's changes over the defaults", () => {
	expect(shown()).toEqual({
		Images: String(DEFAULT_CONCURRENCY_LIMITS.image),
		Videos: String(CONCURRENCY_RANGE.max),
		Speech: String(DEFAULT_CONCURRENCY_LIMITS.speech),
		Captions: String(DEFAULT_CONCURRENCY_LIMITS.captions),
		Sound: String(DEFAULT_CONCURRENCY_LIMITS.sound),
		Music: String(DEFAULT_CONCURRENCY_LIMITS.music),
	});
});

it("saves a raised limit to the account", async () => {
	const raised = DEFAULT_CONCURRENCY_LIMITS.image + 1;

	await click('button[aria-label="Raise the images limit"]');

	expect(updateUser).toHaveBeenCalledWith({
		data: {
			concurrencyLimits: { video: CONCURRENCY_RANGE.max, image: raised },
		},
	});
	expect(shown().Images).toBe(String(raised));
});

it("stops at the ends of the range", () => {
	expect(
		document.querySelector<HTMLButtonElement>(
			'button[aria-label="Raise the videos limit"]',
		)?.disabled,
	).toBe(true);
	expect(
		document.querySelector<HTMLButtonElement>(
			'button[aria-label="Lower the speech limit"]',
		)?.disabled,
	).toBe(true);
});

it("resets every limit to the defaults", async () => {
	await clickButton("Reset to defaults");

	expect(updateUser).toHaveBeenCalledWith({
		data: { concurrencyLimits: {} },
	});
	expect(shown().Videos).toBe(String(DEFAULT_CONCURRENCY_LIMITS.video));
});

it("has nothing to reset once every limit is back at its default", async () => {
	const reset = () =>
		Array.from(document.querySelectorAll("button")).find(
			({ textContent }) => textContent === "Reset to defaults",
		);
	await clickButton("Reset to defaults");
	await click('button[aria-label="Raise the images limit"]');
	expect(reset()?.disabled).toBe(false);

	await click('button[aria-label="Lower the images limit"]');

	expect(reset()?.disabled).toBe(true);
});

it("shows an error when a change can't be saved", async () => {
	updateUser.mockResolvedValueOnce({ error: { message: "offline" } });

	await click('button[aria-label="Raise the music limit"]');

	expect(toastError).toHaveBeenCalledWith(
		expect.objectContaining({
			message: "Failed to save your account: offline",
		}),
	);
	expect(shown().Music).toBe(String(DEFAULT_CONCURRENCY_LIMITS.music));
});
