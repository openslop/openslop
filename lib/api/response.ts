import { NextResponse } from "next/server";
import { OUT_OF_BALANCE_STATUS, type ApiErrorEnvelope } from "./error-envelope";

function errorResponse(body: ApiErrorEnvelope, status: number) {
	return NextResponse.json<ApiErrorEnvelope>(body, { status });
}

export function badRequest(message: string) {
	return errorResponse({ error: message }, 400);
}

export function notFound() {
	return errorResponse({ error: "Not found" }, 404);
}

export function serverError(message: string) {
	return errorResponse({ error: message }, 500);
}

export function unauthorized(message = "Unauthorized") {
	return errorResponse({ error: message }, 401);
}

export function outOfBalance() {
	return errorResponse(
		{
			error:
				"You've run out of balance for OpenSlop models. Add funds, or pick a different provider in Settings > Models. Contact hi@openslop.ai or post on our Discord for help: https://discord.gg/zeP5482ced",
		},
		OUT_OF_BALANCE_STATUS,
	);
}
