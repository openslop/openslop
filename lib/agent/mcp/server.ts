import { asSchema, type ToolSet } from "ai";
import type { SupabaseClient } from "@supabase/supabase-js";
import { fetchOk } from "@/lib/api/asset-bundle";
import { blobStore } from "@/lib/blob";
import { resizedImage } from "@/lib/providers/resized-image";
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
import type { ServerToolContext } from "./server-tools/define-server-tool";
import { SERVER_TOOLS } from "./server-tools/registry";

type AiTool = ToolSet[string];

type ToModelOutput = AiTool["toModelOutput"];

type McpUser = { supabase: SupabaseClient; userId: string };

type McpContext = McpUser & ServerToolContext;

type McpTool = {
	description: AiTool["description"];
	inputSchema: object;
	run: (input: unknown, ctx: McpContext) => Promise<BridgeOutcome>;
	toModelOutput?: ToModelOutput;
};

const sloppyTool = (name: string, spec: AiTool): McpTool => ({
	description: spec.description,
	inputSchema: { type: "object", ...asSchema(spec.inputSchema).jsonSchema },
	run: (input, { supabase, userId }) =>
		runInOpenProject(supabase, userId, name, input),
	toModelOutput: spec.toModelOutput,
});

const TOOLS: Record<string, McpTool> = {
	...Object.fromEntries(
		Object.entries<AiTool>(SLOPPY_TOOLS).map(([name, spec]) => [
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

type ContentPart = Extract<
	Awaited<ReturnType<NonNullable<ToModelOutput>>>,
	{ type: "content" }
>["value"][number];

// Every MCP client can read a bounded webp, which an SVG or a huge PNG is not.
const MAX_IMAGE_EDGE_PX = 3000;

const textPart = (text: string) => ({ type: "text" as const, text });

const asText = (output: unknown) =>
	typeof output === "string" ? output : JSON.stringify(output);

async function imagePart(url: URL) {
	const copy = await resizedImage("mcp", url, MAX_IMAGE_EDGE_PX);
	// The tab's answer is unchecked, so fetching anything outside our store would be SSRF.
	if (!blobStore.holds(copy.href)) return textPart(`not shown: ${url.href}`);
	const blob = await (await fetchOk(copy.href, "image")).blob();
	return {
		type: "image" as const,
		data: Buffer.from(await blob.arrayBuffer()).toString("base64"),
		mimeType: blob.type,
	};
}

function toMcpPart(part: ContentPart) {
	if (part.type === "text") return textPart(part.text);
	if (part.type === "file" && part.data.type === "url")
		return imagePart(part.data.url);
	throw new Error(`MCP can't carry a ${part.type} part of a tool result`);
}

/** What the agent sees is what Sloppy's model sees. */
async function toMcpContent(
	toModelOutput: ToModelOutput,
	input: unknown,
	output: unknown,
) {
	const result = await toModelOutput?.({
		toolCallId: crypto.randomUUID(),
		input,
		output,
	});
	if (!result) return [textPart(asText(output))];
	if (result.type !== "content")
		throw new Error(`MCP can't carry a ${result.type} tool result`);
	return Promise.all(result.value.map(toMcpPart));
}

const toolError = (message: string) => ({
	isError: true,
	content: [textPart(message)],
});

async function callTool(name: string, input: unknown, ctx: McpContext) {
	const tool = TOOLS[name];
	if (!tool) return toolError(`${name} is not an OpenSlop tool.`);
	const outcome = await tool.run(input, ctx);
	if (!outcome.ok) return toolError(outcome.errorText);
	return {
		content: await toMcpContent(tool.toModelOutput, input, outcome.output),
	};
}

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
	server.setRequestHandler(CallToolRequestSchema, ({ params }) =>
		callTool(params.name, params.arguments ?? {}, ctx),
	);
	const transport = new WebStandardStreamableHTTPServerTransport({
		sessionIdGenerator: undefined,
		enableJsonResponse: true,
	});
	await server.connect(transport);
	return transport.handleRequest(request);
}
