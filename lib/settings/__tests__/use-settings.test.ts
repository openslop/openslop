// @vitest-environment happy-dom

import { act, createElement } from "react";
import { createRoot } from "react-dom/client";
import { Toaster } from "sonner";
import { beforeEach, describe, expect, it, onTestFinished, vi } from "vitest";
import { OUT_OF_BALANCE_STATUS } from "@/lib/api/error-envelope";
import { ApiError } from "@/lib/clients/http";
import { HOSTED_PROVIDER } from "@/lib/connectors/provider-catalog";
import { toastError } from "@/lib/toast-error";
import { closeSettings, openSettings } from "../use-settings";

beforeEach(() => {
	window.history.replaceState(null, "", "/projects/p1?view=canvas");
});

describe("openSettings", () => {
	it("opens the funds dialog from Add funds, keeping the page's own query", async () => {
		vi.useFakeTimers();
		const container = document.body.appendChild(document.createElement("div"));
		const root = createRoot(container);
		onTestFinished(() => act(() => root.unmount()));
		act(() => root.render(createElement(Toaster)));
		act(() => {
			toastError(
				new ApiError("You've run out of balance", null, OUT_OF_BALANCE_STATUS),
			);
			vi.runAllTimers();
		});

		Array.from(container.querySelectorAll("button"))
			.find(({ textContent }) => textContent === "Add funds")
			?.click();

		expect(window.location.search).toBe(
			`?view=canvas&settings=models&provider=${HOSTED_PROVIDER}`,
		);
	});

	it("closes the funds dialog when only the tab is asked for", () => {
		openSettings("models", HOSTED_PROVIDER);

		openSettings("models");

		expect(window.location.search).toBe("?view=canvas&settings=models");
	});
});

describe("closeSettings", () => {
	it("closes settings and the funds dialog, keeping the page's own query", () => {
		openSettings("models", HOSTED_PROVIDER);

		closeSettings();

		expect(window.location.search).toBe("?view=canvas");
	});
});
