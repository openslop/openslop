import { NextResponse } from "next/server";
import { isLocalMode } from "@/lib/local-mode";
import { OUT_OF_BALANCE_STATUS, type ApiErrorEnvelope } from "./error-envelope";

function errorResponse(error: string, status: number) {
	return NextResponse.json<ApiErrorEnvelope>({ error }, { status });
}

export function badRequest(message: string) {
	return errorResponse(message, 400);
}

export function notFound() {
	return errorResponse("Not found", 404);
}

export function serverError(message: string) {
	return errorResponse(message, 500);
}

export function unauthorized(message = "Unauthorized") {
	return errorResponse(message, 401);
}

export function outOfBalance() {
	return errorResponse(
		isLocalMode()
			? "Local mode runs on your own AI keys. Add a provider and pick its models in Settings > Models."
			: "You've run out of balance for OpenSlop models. Add funds, or pick a different provider in Settings > Models. Contact hi@openslop.ai or post on our Discord for help: https://discord.gg/zeP5482ced",
		OUT_OF_BALANCE_STATUS,
	);
}
