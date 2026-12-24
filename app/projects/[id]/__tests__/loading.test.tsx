import { expect, it } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import Loading from "../loading";

it("announces the project is loading", () => {
	const html = renderToStaticMarkup(<Loading />);
	expect(html).toContain('role="status"');
	expect(html).toContain("Loading your project…");
});
