import { describe, expect, it } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { ShowcasePanel } from "../showcase-panel";

describe("ShowcasePanel", () => {
	it("keeps what it shows in reach of screen readers", () => {
		const html = renderToStaticMarkup(
			<ShowcasePanel>
				<p>Your balance</p>
			</ShowcasePanel>,
		);
		expect(html).not.toContain("aria-hidden");
		expect(html).toMatch(/<aside[^>]*><p>Your balance<\/p><\/aside>/);
	});

	it("adds no empty landmark when there is nothing to show", () => {
		expect(renderToStaticMarkup(<ShowcasePanel />)).not.toContain("<aside");
	});
});
