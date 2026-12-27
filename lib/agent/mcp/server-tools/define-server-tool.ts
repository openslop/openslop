import { asSchema } from "ai";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { z } from "zod";
import type { BridgeOutcome } from "../bridge";

export type McpUser = { supabase: SupabaseClient; userId: string };

export type McpContext = McpUser & { origin: string };

/** No Supabase client: an agent's own reaches no table. */
type ServerToolContext = Omit<McpContext, "supabase">;

/** A tool only the user's own agent gets over MCP. It runs on the server, so it works with no project open. */
export function defineServerTool<Input>({
	description,
	input,
	execute,
}: {
	description: string;
	input: z.ZodType<Input>;
	execute: (input: Input, ctx: ServerToolContext) => Promise<unknown>;
}) {
	return {
		description,
		inputSchema: asSchema(input).jsonSchema,
		run: async (
			raw: unknown,
			ctx: ServerToolContext,
		): Promise<BridgeOutcome> => {
			const parsed = input.safeParse(raw);
			return parsed.success
				? { ok: true, output: await execute(parsed.data, ctx) }
				: {
						ok: false,
						errorText: `That input doesn't fit: ${parsed.error.message}`,
					};
		},
	};
}
