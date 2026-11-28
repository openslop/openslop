import { describe, expect, it } from "vitest";
import { scrollTopFor } from "../scroll-into-container";

const extent = (top: number, height: number) => ({ top, height });

describe("scrollTopFor", () => {
	it("centers a node that sits below the container", () => {
		expect(scrollTopFor(extent(100, 500), extent(400, 100), 0)).toBe(100);
	});

	it("keeps the container's existing scroll offset in the result", () => {
		expect(scrollTopFor(extent(100, 500), extent(400, 100), 250)).toBe(350);
	});

	it("centers a node that sits above the current viewport", () => {
		expect(scrollTopFor(extent(100, 500), extent(-300, 100), 800)).toBe(200);
	});

	it("never scrolls past the top of the container", () => {
		expect(scrollTopFor(extent(100, 500), extent(120, 40), 0)).toBe(0);
	});
});
