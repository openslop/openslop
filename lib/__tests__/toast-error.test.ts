// @vitest-environment happy-dom

import { act, createElement } from "react";
import { createRoot } from "react-dom/client";
import { describe, expect, it, onTestFinished, vi } from "vitest";
import { toast, Toaster } from "sonner";
import { OUT_OF_BALANCE_STATUS } from "../api/error-envelope";
import { ApiError } from "../clients/http";
import { HOSTED_PROVIDER } from "../connectors/provider-catalog";
import { toastError } from "../toast-error";

vi.mock("sonner", { spy: true });

const errorToast = vi.mocked(toast.error);

describe("toastError", () => {
	it("stringifies non-Error causes", () => {
		toastError("plain rejection");
		expect(errorToast).toHaveBeenCalledWith(
			"plain rejection",
			expect.anything(),
		);
	});

	it("reads the message of a plain object, as a refused save rejects with", () => {
		toastError({ message: "permission denied", code: "42501" }, "Save failed");
		expect(errorToast).toHaveBeenCalledWith(
			"Save failed: permission denied",
			expect.anything(),
		);
	});

	it("stays open until the user dismisses it", () => {
		toastError(new Error("boom"));
		expect(errorToast).toHaveBeenCalledWith("boom", {
			duration: Number.POSITIVE_INFINITY,
			closeButton: true,
		});
	});

	it("shows the request id a failed route answered with", () => {
		toastError(new ApiError("Export failed", "iad1::abc-123", 500));
		expect(errorToast).toHaveBeenCalledWith("Export failed", {
			duration: Number.POSITIVE_INFINITY,
			closeButton: true,
			description: "Request iad1::abc-123",
		});
	});

	it("opens the funds dialog from Add funds when the hosted balance has run out", () => {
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

		act(() =>
			Array.from(container.querySelectorAll("button"))
				.find(({ textContent }) => textContent === "Add funds")
				?.click(),
		);

		expect(window.location.search).toBe(
			`?settings=models&provider=${HOSTED_PROVIDER}`,
		);
	});

	it("offers no top-up in local mode, where there is nothing to pay", () => {
		vi.stubEnv("NEXT_PUBLIC_OPENSLOP_LOCAL", "1");
		toastError(
			new ApiError("You've run out of balance", null, OUT_OF_BALANCE_STATUS),
		);
		expect(errorToast).toHaveBeenLastCalledWith(
			"You've run out of balance",
			expect.objectContaining({ action: undefined }),
		);
	});

	it("lets caller options override the defaults", () => {
		toastError(new Error("boom"), "Save failed", {
			id: "autosave",
			duration: 4000,
		});
		expect(errorToast).toHaveBeenCalledWith("Save failed: boom", {
			duration: 4000,
			closeButton: true,
			id: "autosave",
		});
	});
});
