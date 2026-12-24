import { describe, expect, it } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import Loading from "@/app/projects/[id]/loading";
import { AnimatedMark } from "../animated-mark";

describe("project loading", () => {
	it("announces the project is loading", () => {
		const html = renderToStaticMarkup(<Loading />);
		expect(html).toContain('role="status"');
		expect(html).toContain("Loading your project…");
	});

	it("keeps the mark on screen however long the load takes", () => {
		const html = renderToStaticMarkup(<Loading />);
		expect(html).toContain("animate-mark-rise");
		expect(html).not.toContain("animate-mark-welcome");
	});
});

describe("AnimatedMark", () => {
	it("dims at the end of the welcome", () => {
		expect(renderToStaticMarkup(<AnimatedMark />)).toContain(
			"animate-mark-welcome",
		);
	});
});
