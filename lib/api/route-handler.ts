import { NextRequest } from "next/server";
import type { User } from "@supabase/supabase-js";
import { z } from "zod";
import { logger } from "./logger";
import { badRequest, notFound } from "./response";
import { withHostedBalance, withErrorEnvelope, withSession } from "./with-auth";

type AuthTier = typeof withSession;

type ParseResult<T> = { ok: true; data: T } | { ok: false; response: Response };

function toResult<TSchema extends z.ZodType>(
	schema: TSchema,
	input: unknown,
	label: string,
): ParseResult<z.infer<TSchema>> {
	const parsed = schema.safeParse(input);
	if (parsed.success) return { ok: true, data: parsed.data };
	const { message } = parsed.error.issues[0];
	logger.warn(`${label}: ${message}`);
	return { ok: false, response: badRequest(message) };
}

async function parseBody<TSchema extends z.ZodType>(
	request: NextRequest,
	schema: TSchema,
	label: string,
): Promise<ParseResult<z.infer<TSchema>>> {
	let body: unknown;
	try {
		body = await request.json();
	} catch {
		logger.warn(`${label}: malformed JSON body`);
		return { ok: false, response: badRequest("Invalid JSON") };
	}
	return toResult(schema, body, label);
}

function parseSearchParams<TSchema extends z.ZodType>(
	request: NextRequest,
	schema: TSchema,
	label: string,
): ParseResult<z.infer<TSchema>> {
	return toResult(
		schema,
		Object.fromEntries(request.nextUrl.searchParams),
		label,
	);
}

/** Turns a request into validated data, or into the 400 that explains why not. */
type ParseSource = <TSchema extends z.ZodType>(
	request: NextRequest,
	schema: TSchema,
	label: string,
) => ParseResult<z.infer<TSchema>> | Promise<ParseResult<z.infer<TSchema>>>;

type RouteOptions<TSchema extends z.ZodType, TContext> = {
	schema: TSchema;
	label: string;
	handle: (ctx: TContext) => Promise<Response>;
};

async function withParsed<TData>(
	parsing: ParseResult<TData> | Promise<ParseResult<TData>>,
	handle: (data: TData) => Promise<Response>,
): Promise<Response> {
	const parsed = await parsing;
	return parsed.ok ? handle(parsed.data) : parsed.response;
}

function routeHandler(authTier: AuthTier, parse: ParseSource) {
	return function createHandler<TSchema extends z.ZodType>(
		options: RouteOptions<
			TSchema,
			{ user: User; input: z.infer<TSchema>; request: NextRequest }
		>,
	) {
		return async (request: NextRequest) =>
			authTier(options.label, (user) =>
				withParsed(parse(request, options.schema, options.label), (input) =>
					options.handle({ user, input, request }),
				),
			);
	};
}

export const createHostedRouteHandler = routeHandler(
	withHostedBalance,
	parseBody,
);
export const createSessionRouteHandler = routeHandler(withSession, parseBody);
export const createSessionQueryRouteHandler = routeHandler(
	withSession,
	parseSearchParams,
);

/**
 * Routes addressed by their path. The segments are parsed like any other
 * external input, and a shape the schema will not take names nothing that
 * exists, so it answers 404 rather than surfacing the mismatch.
 */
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

function publicRouteHandler(parse: ParseSource) {
	return function createHandler<TSchema extends z.ZodType>(
		options: RouteOptions<
			TSchema,
			{ input: z.infer<TSchema>; request: NextRequest }
		>,
	) {
		return async (request: NextRequest) =>
			withErrorEnvelope(options.label, () =>
				withParsed(parse(request, options.schema, options.label), (input) =>
					options.handle({ input, request }),
				),
			);
	};
}

export const createPublicRouteHandler = publicRouteHandler(parseBody);
export const createPublicQueryRouteHandler =
	publicRouteHandler(parseSearchParams);
