// @vitest-environment happy-dom

import { expect, it } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { ShowcasePanel } from "../showcase-panel";

it("keeps what it shows in reach of screen readers", () => {
	document.body.innerHTML = renderToStaticMarkup(
		<ShowcasePanel>
			<p id="balance">Your balance</p>
		</ShowcasePanel>,
	);

	expect(
		document.querySelector("#balance")?.closest("[aria-hidden]"),
	).toBeNull();
});
