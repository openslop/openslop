import { asSchema, type ToolSet } from "ai";
import { Server } from "@modelcontextprotocol/sdk/server/index.js";
import { WebStandardStreamableHTTPServerTransport } from "@modelcontextprotocol/sdk/server/webStandardStreamableHttp.js";
import {
	CallToolRequestSchema,
	ListToolsRequestSchema,
} from "@modelcontextprotocol/sdk/types.js";
import { OPENSLOP_INSTRUCTIONS } from "../prompt";
import { SLOPPY_TOOLS } from "../tools/registry";
import type { BridgeOutcome } from "./bridge";
import { runInOpenProject } from "./run-in-open-project";
import type { McpContext, McpUser } from "./server-tools/define-server-tool";
import { SERVER_TOOLS } from "./server-tools/registry";

type McpTool = {
	description: ToolSet[string]["description"];
	inputSchema: object;
	run: (input: unknown, ctx: McpContext) => Promise<BridgeOutcome>;
};

const sloppyTool = (name: string, spec: ToolSet[string]): McpTool => ({
	description: spec.description,
	inputSchema: { type: "object", ...asSchema(spec.inputSchema).jsonSchema },
	run: (input, { supabase, userId }) =>
		runInOpenProject(supabase, userId, name, input),
});

const TOOLS: Record<string, McpTool> = {
	...Object.fromEntries(
		Object.entries<ToolSet[string]>(SLOPPY_TOOLS).map(([name, spec]) => [
			name,
			sloppyTool(name, spec),
		]),
	),
	...SERVER_TOOLS,
};

const TOOL_LIST = Object.entries(TOOLS).map(
	([name, { description, inputSchema }]) => ({
		name,
		description,
		inputSchema,
	}),
);

/** The tools as a stateless MCP server, each call run as `user`. */
export async function handleMcp(
	request: Request,
	user: McpUser,
): Promise<Response> {
	const ctx = { ...user, origin: new URL(request.url).origin };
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
