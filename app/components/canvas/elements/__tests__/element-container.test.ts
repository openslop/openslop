import { describe, expect, it } from "vitest";
import { sidewaysScrollLeft } from "../element-container";

const row = { scrollLeft: 0, scrollWidth: 300, clientWidth: 200 };
const down = { deltaX: 0, deltaY: 40 };

describe("sidewaysScrollLeft", () => {
	it("moves a row that has room by the wheel's vertical turn", () => {
		expect(sidewaysScrollLeft(row, down)).toBe(40);
		expect(
			sidewaysScrollLeft(
				{ ...row, scrollLeft: 60 },
				{ deltaX: 0, deltaY: -40 },
			),
		).toBe(20);
	});

	it("stops at the row's end", () => {
		expect(sidewaysScrollLeft({ ...row, scrollLeft: 80 }, down)).toBe(100);
	});

	it("leaves the page to scroll once the row can't move", () => {
		expect(sidewaysScrollLeft({ ...row, clientWidth: 300 }, down)).toBeNull();
		expect(sidewaysScrollLeft({ ...row, scrollLeft: 100.5 }, down)).toBeNull();
		expect(sidewaysScrollLeft(row, { deltaX: 0, deltaY: -40 })).toBeNull();
	});

	it("leaves a sideways swipe to the browser", () => {
		expect(sidewaysScrollLeft(row, { deltaX: 40, deltaY: 10 })).toBeNull();
	});
});
