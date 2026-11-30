// @vitest-environment happy-dom

import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { toast } from "sonner";
import { CHECK_INTERVAL_MS, NewVersionWatcher } from "../new-version-watcher";

vi.mock("sonner", () => ({ toast: vi.fn() }));

const served = vi.fn<() => string | null>();
let visibility: DocumentVisibilityState;
let root: Root;

const show = (state: DocumentVisibilityState) => {
	visibility = state;
	document.dispatchEvent(new Event("visibilitychange"));
};

const tick = () => act(() => vi.advanceTimersByTimeAsync(CHECK_INTERVAL_MS));

beforeEach(() => {
	vi.useFakeTimers();
	visibility = "visible";
	vi.spyOn(document, "visibilityState", "get").mockImplementation(
		() => visibility,
	);
	vi.stubGlobal(
		"fetch",
		vi.fn(async () => Response.json({ deploymentId: served() })),
	);
	vi.stubEnv("NEXT_DEPLOYMENT_ID", "dpl-1");
	root = createRoot(document.body.appendChild(document.createElement("div")));
	act(() => root.render(<NewVersionWatcher />));
});

afterEach(() => {
	act(() => root.unmount());
	vi.mocked(toast).mockClear();
	vi.unstubAllGlobals();
	vi.useRealTimers();
});

describe("NewVersionWatcher", () => {
	it("stays quiet while the server runs this page's deployment", async () => {
		served.mockReturnValue("dpl-1");
		await tick();
		expect(toast).not.toHaveBeenCalled();
	});

	it("keeps offering one reload toast while a newer deployment runs", async () => {
		served.mockReturnValue("dpl-2");
		await tick();
		await tick();
		expect(toast).toHaveBeenCalledTimes(2);
		expect(toast).toHaveBeenLastCalledWith(
			expect.any(String),
			expect.objectContaining({ id: "new-version" }),
		);
	});

	it("asks when the tab comes back into view, never while hidden", async () => {
		served.mockReturnValue("dpl-2");
		show("hidden");
		await tick();
		expect(fetch).not.toHaveBeenCalled();

		await act(async () => show("visible"));
		await vi.waitFor(() => expect(toast).toHaveBeenCalledOnce());
	});
});
