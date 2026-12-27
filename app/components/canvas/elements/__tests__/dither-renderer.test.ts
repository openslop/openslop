// @vitest-environment happy-dom

import { describe, expect, it, vi } from "vitest";

describe("without WebGL2", () => {
	it("leaves tiles plain instead of throwing", async () => {
		const { animateDither, stillDither } =
			await vi.importActual<typeof import("../dither-renderer")>(
				"../dither-renderer",
			);

		expect(() => {
			animateDither(document.createElement("canvas"))?.();
			stillDither(document.createElement("div"))?.();
		}).not.toThrow();
	});
});
