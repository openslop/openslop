import { NextRequest } from "next/server";
import type { User } from "@supabase/supabase-js";
import { z } from "zod";
import { logger } from "./logger";
import { badRequest, notFound } from "./response";
import { withHostedBalance, withErrorEnvelope, withSession } from "./with-auth";

type AuthTier = typeof withSession;

type ReadInput = (request: NextRequest) => unknown;

const readBody: ReadInput = (request) => request.json();

const readSearchParams: ReadInput = (request) =>
	Object.fromEntries(request.nextUrl.searchParams);

type RouteOptions<TSchema extends z.ZodType, TContext> = {
	schema: TSchema;
	label: string;
	handle: (ctx: TContext) => Promise<Response>;
};

async function withInput<TSchema extends z.ZodType>(
	request: NextRequest,
	read: ReadInput,
	{ schema, label }: { schema: TSchema; label: string },
	handle: (input: z.infer<TSchema>) => Promise<Response>,
): Promise<Response> {
	let raw: unknown;
	try {
		raw = await read(request);
	} catch {
		logger.warn(`${label}: malformed JSON body`);
		return badRequest("Invalid JSON");
	}
	const parsed = schema.safeParse(raw);
	if (parsed.success) return handle(parsed.data);
	const { message } = parsed.error.issues[0];
	logger.warn(`${label}: ${message}`);
	return badRequest(message);
}

function routeHandler(authTier: AuthTier, read: ReadInput) {
	return function createHandler<TSchema extends z.ZodType>(
		options: RouteOptions<
			TSchema,
			{ user: User; input: z.infer<TSchema>; request: NextRequest }
		>,
	) {
		return async (request: NextRequest) =>
			authTier(options.label, (user) =>
				withInput(request, read, options, (input) =>
					options.handle({ user, input, request }),
				),
			);
	};
}

export const createHostedRouteHandler = routeHandler(
	withHostedBalance,
	readBody,
);
export const createSessionRouteHandler = routeHandler(withSession, readBody);
export const createSessionQueryRouteHandler = routeHandler(
	withSession,
	readSearchParams,
);

/** Path-addressed routes: a segment the schema rejects names nothing, so it answers 404. */
export function createSessionParamRouteHandler<TSchema extends z.ZodType>(
	options: RouteOptions<
		TSchema,
		{ user: User; params: z.infer<TSchema>; request: NextRequest }
	>,
) {
	return async (request: NextRequest, context: { params: Promise<unknown> }) =>
		withSession(options.label, async (user) => {
			const parsed = options.schema.safeParse(await context.params);
			if (!parsed.success) return notFound();
			return options.handle({ user, params: parsed.data, request });
		});
}

function publicRouteHandler(read: ReadInput) {
	return function createHandler<TSchema extends z.ZodType>(
		options: RouteOptions<
			TSchema,
			{ input: z.infer<TSchema>; request: NextRequest }
		>,
	) {
		return async (request: NextRequest) =>
			withErrorEnvelope(options.label, () =>
				withInput(request, read, options, (input) =>
					options.handle({ input, request }),
				),
			);
	};
}

export const createPublicRouteHandler = publicRouteHandler(readBody);
export const createPublicQueryRouteHandler =
	publicRouteHandler(readSearchParams);
