import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { holdReloadFor, reloadWhenSaved } from "../reload-when-saved";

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

describe("reloadWhenSaved", () => {
	it("reloads when nothing holds it back", async () => {
		await reloadWhenSaved();
		expect(reload).toHaveBeenCalledOnce();
	});

	it("reloads once every holder has saved", async () => {
		hold(true);
		hold(true);
		await reloadWhenSaved();
		expect(reload).toHaveBeenCalledOnce();
	});

	it("stays on the page when a holder could not save", async () => {
		hold(true);
		hold(false);
		await reloadWhenSaved();
		expect(reload).not.toHaveBeenCalled();
	});
});
