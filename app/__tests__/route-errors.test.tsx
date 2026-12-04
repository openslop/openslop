import { describe, expect, it } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import ErrorPage from "../error";
import GlobalError from "../global-error";
import NotFound from "../not-found";

const props = { error: new Error("boom"), retry: () => {} };

describe("error pages", () => {
	it("error.tsx shows the message and a Try again button", () => {
		const html = renderToStaticMarkup(<ErrorPage {...props} />);
		expect(html).toContain("boom");
		expect(html).toMatch(/<button[^>]*>Try again<\/button>/);
	});

	it("error.tsx announces the message and keeps its main landmark", () => {
		const html = renderToStaticMarkup(<ErrorPage {...props} />);
		expect(html).toMatch(/<main(?![^>]*role=)[^>]*>/);
		expect(html).toMatch(/<p role="alert"[^>]*>boom<\/p>/);
	});

	it("global-error.tsx wraps the same page in its own document", () => {
		const html = renderToStaticMarkup(<GlobalError {...props} />);
		expect(html).toMatch(/^<html/);
		expect(html).toContain("Try again");
	});

	it("not-found.tsx reads its styled 404 once, as plain text", () => {
		const html = renderToStaticMarkup(<NotFound />);
		expect(html).not.toContain('aria-label="404"');
		expect(html).toContain('<span class="sr-only">404</span>');
	});
});
