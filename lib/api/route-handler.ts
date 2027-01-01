import { NextRequest } from "next/server";
import type { User } from "@supabase/supabase-js";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { balanceLevel, readBalanceUsd } from "@/lib/user/balance";
import { getUser } from "./auth";
import { logger } from "./logger";
import { badRequest, notFound, outOfBalance, unauthorized } from "./response";
import { withErrorEnvelope } from "./with-error-envelope";

/** Who is calling, or the answer that turns them away. */
type Authorize<TCaller> = () => Promise<TCaller | Response>;

const authorizePublic = async () => ({});

const authorizeSession: Authorize<{ user: User }> = async () => {
	const user = await getUser();
	return user ? { user } : unauthorized();
};

// Post-paid: jobs already running may take the balance a little below zero.
const authorizeHosted: Authorize<{ user: User }> = async () => {
	const caller = await authorizeSession();
	if (caller instanceof Response) return caller;
	const balanceUsd = await readBalanceUsd(await createClient());
	return balanceLevel(balanceUsd) === "empty" ? outOfBalance() : caller;
};

type ReadInput = (request: NextRequest) => unknown;

const readBody: ReadInput = (request) => request.json();

const readSearchParams: ReadInput = (request) =>
	Object.fromEntries(request.nextUrl.searchParams);

type RouteOptions<TSchema extends z.ZodType, TContext> = {
	schema: TSchema;
	label: string;
	handle: (ctx: TContext) => Promise<Response>;
};

async function parseInput<TSchema extends z.ZodType>(
	request: NextRequest,
	read: ReadInput,
	{ schema, label }: { schema: TSchema; label: string },
): Promise<z.infer<TSchema> | Response> {
	let raw: unknown;
	try {
		raw = await read(request);
	} catch {
		logger.warn(`${label}: malformed JSON body`);
		return badRequest("Invalid JSON");
	}
	const parsed = schema.safeParse(raw);
	if (parsed.success) return parsed.data;
	const { message } = parsed.error.issues[0];
	logger.warn(`${label}: ${message}`);
	return badRequest(message);
}

const routeHandler =
	<TCaller>(authorize: Authorize<TCaller>, read: ReadInput) =>
	<TSchema extends z.ZodType>(
		options: RouteOptions<
			TSchema,
			TCaller & { input: z.infer<TSchema>; request: NextRequest }
		>,
	) =>
	(request: NextRequest) =>
		withErrorEnvelope(options.label, async () => {
			const caller = await authorize();
			if (caller instanceof Response) return caller;
			const input = await parseInput(request, read, options);
			if (input instanceof Response) return input;
			return options.handle({ ...caller, input, request });
		});

export const createHostedRouteHandler = routeHandler(authorizeHosted, readBody);
export const createSessionRouteHandler = routeHandler(
	authorizeSession,
	readBody,
);
export const createSessionQueryRouteHandler = routeHandler(
	authorizeSession,
	readSearchParams,
);
export const createPublicRouteHandler = routeHandler(authorizePublic, readBody);
export const createPublicQueryRouteHandler = routeHandler(
	authorizePublic,
	readSearchParams,
);

/** Path-addressed routes: a segment the schema rejects names nothing, so it answers 404. */
export const createSessionParamRouteHandler =
	<TSchema extends z.ZodType>(
		options: RouteOptions<
			TSchema,
			{ user: User; params: z.infer<TSchema>; request: NextRequest }
		>,
	) =>
	(request: NextRequest, context: { params: Promise<unknown> }) =>
		withErrorEnvelope(options.label, async () => {
			const caller = await authorizeSession();
			if (caller instanceof Response) return caller;
			const parsed = options.schema.safeParse(await context.params);
			if (!parsed.success) return notFound();
			return options.handle({ ...caller, params: parsed.data, request });
		});
