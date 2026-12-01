"use client";

import { toast, type ExternalToast } from "sonner";
import { OUT_OF_BALANCE_STATUS } from "./api/error-envelope";
import { ApiError } from "./clients/http";
import { MANAGED_PROVIDER } from "./connectors/provider-catalog";
import { errorMessage } from "./errors";
import { isLocalMode } from "./local-mode";
import { openSettings } from "./settings/use-settings";

const requestIdLine = (error: unknown): string | undefined =>
	error instanceof ApiError && error.requestId
		? `Request ${error.requestId}`
		: undefined;

const addFunds: ExternalToast["action"] = {
	label: "Add funds",
	onClick: () => openSettings("models", MANAGED_PROVIDER),
};

const actionFor = (error: unknown) =>
	!isLocalMode() &&
	error instanceof ApiError &&
	error.status === OUT_OF_BALANCE_STATUS
		? addFunds
		: undefined;

/**
 * The one way an error reaches the user. Callers hand over the raw cause; this
 * decides what a human sees. `options` only styles the toast.
 */
export function toastError(
	error: unknown,
	label?: string,
	options?: ExternalToast,
): void {
	const message = errorMessage(error);
	toast.error(label ? `${label}: ${message}` : message, {
		duration: Number.POSITIVE_INFINITY,
		closeButton: true,
		description: requestIdLine(error),
		action: actionFor(error),
		...options,
	});
}
