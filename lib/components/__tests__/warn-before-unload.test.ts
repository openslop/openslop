// @vitest-environment happy-dom

import { describe, expect, it } from "vitest";
import { warnBeforeUnload } from "../warn-before-unload";

const leave = () => {
	const event = new Event("beforeunload", { cancelable: true });
	window.dispatchEvent(event);
	return event.defaultPrevented;
};

describe("warnBeforeUnload", () => {
	it("asks before leaving only while work would be lost", () => {
		let unsafe = true;
		const stop = warnBeforeUnload(() => unsafe);

		expect(leave()).toBe(true);
		unsafe = false;
		expect(leave()).toBe(false);
		stop();
	});

	it("stops asking once removed", () => {
		warnBeforeUnload(() => true)();

		expect(leave()).toBe(false);
	});
});
