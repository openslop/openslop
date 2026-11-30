import { asSchema, type ToolSet } from "ai";
import type { SupabaseClient } from "@supabase/supabase-js";
import { Server } from "@modelcontextprotocol/sdk/server/index.js";
import { WebStandardStreamableHTTPServerTransport } from "@modelcontextprotocol/sdk/server/webStandardStreamableHttp.js";
import {
	CallToolRequestSchema,
	ListToolsRequestSchema,
} from "@modelcontextprotocol/sdk/types.js";
import { insertProject } from "@/lib/project/api";
import { OPENSLOP_INSTRUCTIONS } from "../prompt";
import { SLOPPY_TOOLS } from "../tools/registry";
import type { BridgeOutcome } from "./bridge";
import { callTab } from "./call-tab";

export type McpContext = {
	supabase: SupabaseClient;
	userId: string;
	origin: string;
};

type McpTool = {
	description: ToolSet[string]["description"];
	inputSchema: object;
	run: (input: unknown, ctx: McpContext) => Promise<BridgeOutcome>;
};

const inTab = (name: string, spec: ToolSet[string]): McpTool => ({
	description: spec.description,
	inputSchema: { type: "object", ...asSchema(spec.inputSchema).jsonSchema },
	run: (input, { supabase, userId }) => callTab(supabase, userId)(name, input),
});

const newSlop: McpTool = {
	description:
		"Make a new, empty slop (an OpenSlop project) and get its link. Use it whenever the user asks for a new slop or video, even if a project is open, since every other tool works in the project tab opened last. Ask the user to open the link, wait until they say it's open, then carry on.",
	inputSchema: { type: "object", properties: {} },
	run: async (_input, { supabase, userId, origin }) => {
		const { id } = await insertProject(supabase, userId);
		return { ok: true, output: { url: `${origin}/projects/${id}` } };
	},
};

/** Sloppy's tools run in the newest open project tab; new_slop runs here, so it works with none open. */
const TOOLS: Record<string, McpTool> = {
	...Object.fromEntries(
		Object.entries<ToolSet[string]>(SLOPPY_TOOLS).map(([name, spec]) => [
			name,
			inTab(name, spec),
		]),
	),
	new_slop: newSlop,
};

const TOOL_LIST = Object.entries(TOOLS).map(
	([name, { description, inputSchema }]) => ({
		name,
		description,
		inputSchema,
	}),
);

/** The tools as a stateless MCP server, each call run as the user in `ctx`. */
export async function handleMcp(
	request: Request,
	ctx: McpContext,
): Promise<Response> {
	// Raw JSON Schemas are the advanced case the low-level Server is kept for.
	const server = new Server(
		{ name: "openslop", version: "1.0.0" },
		{ capabilities: { tools: {} }, instructions: OPENSLOP_INSTRUCTIONS },
	);
	server.setRequestHandler(ListToolsRequestSchema, () => ({
		tools: TOOL_LIST,
	}));
	server.setRequestHandler(CallToolRequestSchema, async ({ params }) => {
		const tool = TOOLS[params.name];
		const outcome: BridgeOutcome = tool
			? await tool.run(params.arguments ?? {}, ctx)
			: { ok: false, errorText: `${params.name} is not an OpenSlop tool.` };
		return outcome.ok
			? { content: [{ type: "text", text: JSON.stringify(outcome.output) }] }
			: { isError: true, content: [{ type: "text", text: outcome.errorText }] };
	});
	const transport = new WebStandardStreamableHTTPServerTransport({
		sessionIdGenerator: undefined,
		enableJsonResponse: true,
	});
	await server.connect(transport);
	return transport.handleRequest(request);
}
