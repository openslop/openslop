// @vitest-environment happy-dom

import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import ErrorPage from "../error";
import GlobalError from "../global-error";

const props = { error: new Error("boom"), retry: () => {} };

const container = document.body.appendChild(document.createElement("div"));
let root: Root;

beforeEach(() => {
	root = createRoot(container);
});

afterEach(() => {
	act(() => root.unmount());
});

describe("error pages", () => {
	it("error.tsx shows what went wrong and retries on Try again", () => {
		const retry = vi.fn();
		act(() => root.render(<ErrorPage {...props} retry={retry} />));

		act(() => container.querySelector("button")?.click());

		expect(container.textContent).toContain("boom");
		expect(retry).toHaveBeenCalledOnce();
	});

	it("error.tsx announces the message and keeps its main landmark", () => {
		act(() => root.render(<ErrorPage {...props} />));

		expect(container.querySelector('[role="alert"]')?.textContent).toBe("boom");
		expect(container.querySelector("main")?.hasAttribute("role")).toBe(false);
	});

	it("error.tsx hides the placeholder message of an error from the server", () => {
		const error = Object.assign(new Error("Minified React error #441"), {
			digest: "123",
		});
		act(() => root.render(<ErrorPage {...props} error={error} />));

		expect(
			container.querySelector('[role="alert"]')?.textContent,
		).not.toContain(error.message);
	});

	it("global-error.tsx wraps the same page in its own document", () => {
		const html = renderToStaticMarkup(<GlobalError {...props} />);
		expect(html).toMatch(/^<html/);
		expect(html).toContain("Try again");
	});
});
