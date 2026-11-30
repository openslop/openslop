// @vitest-environment happy-dom

import { describe, expect, it, vi } from "vitest";
import { packRows } from "../dither-renderer";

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

describe("packRows", () => {
	it("fills a row left to right, then wraps under its tallest tile", () => {
		const { placements, width, height } = packRows(
			[
				{ width: 60, height: 30 },
				{ width: 30, height: 40 },
				{ width: 20, height: 10 },
			],
			100,
		);
		expect(placements).toEqual([
			{ x: 0, y: 0, width: 60, height: 30 },
			{ x: 60, y: 0, width: 30, height: 40 },
			{ x: 0, y: 40, width: 20, height: 10 },
		]);
		expect(width).toBe(90);
		expect(height).toBe(50);
	});

	it("packs nothing into no height", () => {
		expect(packRows([], 100)).toEqual({ placements: [], width: 0, height: 0 });
	});
});
