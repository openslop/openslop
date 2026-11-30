import { asSchema, type ToolSet } from "ai";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { z } from "zod";
import type { BridgeOutcome } from "../bridge";

export type McpUser = { supabase: SupabaseClient; userId: string };

export type McpContext = McpUser & { origin: string };

export type McpTool = {
	description: ToolSet[string]["description"];
	inputSchema: object;
	run: (input: unknown, ctx: McpContext) => Promise<BridgeOutcome>;
};

/** A tool only the user's own agent gets over MCP. It runs on the server, so it works with no project open. */
export function defineMcpTool<Input>({
	description,
	input,
	execute,
}: {
	description: string;
	input: z.ZodType<Input>;
	execute: (input: Input, ctx: McpContext) => Promise<unknown>;
}): McpTool {
	return {
		description,
		inputSchema: asSchema(input).jsonSchema,
		run: async (raw, ctx) => {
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
