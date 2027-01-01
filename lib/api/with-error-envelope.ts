import { headers } from "next/headers";
import { MissingProviderKeyError } from "./provider-keys";
import { logger } from "./logger";
import { badRequest, serverError } from "./response";

export async function withErrorEnvelope(
	label: string,
	run: () => Promise<Response>,
): Promise<Response> {
	try {
		return await run();
	} catch (error) {
		// An unconnected provider is the caller's to fix, so it comes back as a 400.
		if (error instanceof MissingProviderKeyError)
			return badRequest(error.message);
		const requestId = (await headers()).get("x-vercel-id");
		logger.error({ err: error, requestId }, `${label} failed`);
		return serverError(`${label} failed`);
	}
}
