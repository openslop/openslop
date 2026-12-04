import { describe, expect, it } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { Spinner } from "../spinner";

describe("Spinner", () => {
	it("stays out of the name of the control it sits in, like every icon", () => {
		const html = renderToStaticMarkup(<Spinner />);
		expect(html).toContain('aria-hidden="true"');
		expect(html).not.toContain("role=");
		expect(html).not.toContain("aria-label");
	});
});
