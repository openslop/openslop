import { describe, expect, it } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { ExportProgressToast } from "../export-toast";

describe("ExportProgressToast", () => {
	it("names its progressbar", () => {
		const html = renderToStaticMarkup(
			<ExportProgressToast progress={0.4} onView={() => {}} />,
		);
		expect(html).toContain('role="progressbar"');
		expect(html).toContain('aria-label="Export progress"');
		expect(html).toContain('aria-valuenow="40"');
	});
});
