import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { holdReloadFor, reloadWhenReady } from "../reload-when-ready";

const reload = vi.fn();
const releases: (() => void)[] = [];
const hold = (saved: boolean) =>
	releases.push(holdReloadFor(() => Promise.resolve(saved)));

beforeEach(() => {
	vi.stubGlobal("location", { reload });
});

afterEach(() => {
	for (const release of releases.splice(0)) release();
	vi.unstubAllGlobals();
});

describe("reloadWhenReady", () => {
	it("reloads when nothing holds it back", async () => {
		await reloadWhenReady();
		expect(reload).toHaveBeenCalledOnce();
	});

	it("reloads once every holder is ready", async () => {
		hold(true);
		hold(true);
		await reloadWhenReady();
		expect(reload).toHaveBeenCalledOnce();
	});

	it("stays on the page when a holder is not ready", async () => {
		hold(true);
		hold(false);
		await reloadWhenReady();
		expect(reload).not.toHaveBeenCalled();
	});
});
