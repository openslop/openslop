import { asSchema, type ToolSet } from "ai";
import { AssetBundle, fetchOk } from "@/lib/api/asset-bundle";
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
import type { McpContext, McpUser } from "./server-tools/define-server-tool";
import { SERVER_TOOLS } from "./server-tools/registry";

type ToModelOutput = ToolSet[string]["toModelOutput"];

type McpTool = {
	description: ToolSet[string]["description"];
	inputSchema: object;
	run: (input: unknown, ctx: McpContext) => Promise<BridgeOutcome>;
	toModelOutput?: ToModelOutput;
};

const sloppyTool = (name: string, spec: ToolSet[string]): McpTool => ({
	description: spec.description,
	inputSchema: { type: "object", ...asSchema(spec.inputSchema).jsonSchema },
	run: (input, { supabase, userId }) =>
		runInOpenProject(supabase, userId, name, input),
	toModelOutput: spec.toModelOutput,
});

type ModelPart = Extract<
	Awaited<ReturnType<NonNullable<ToModelOutput>>>,
	{ type: "content" }
>["value"][number];

// Every MCP client can read a bounded webp, which an SVG or a huge PNG is not.
const MAX_IMAGE_EDGE_PX = 3000;

const text = (text: string) => ({ type: "text" as const, text });

async function image(url: URL) {
	const copy = await resizedImage("mcp", url, MAX_IMAGE_EDGE_PX);
	// The tab's answer is unchecked, so fetching anything outside our store would be SSRF.
	if (!AssetBundle.holds(copy.href)) return text(`not shown: ${url.href}`);
	const blob = await (await fetchOk(copy.href, "image")).blob();
	return {
		type: "image" as const,
		data: Buffer.from(await blob.arrayBuffer()).toString("base64"),
		mimeType: blob.type,
	};
}

function mcpPart(part: ModelPart) {
	if (part.type === "text") return text(part.text);
	if (part.type === "file" && part.data.type === "url")
		return image(part.data.url);
	throw new Error(`MCP can't carry a ${part.type} part of a tool result`);
}

const toolError = (message: string) => ({
	isError: true,
	content: [text(message)],
});

/** What the agent sees is what Sloppy's model sees: the tool's own model output, else the output as text. */
async function mcpContent(
	toModelOutput: ToModelOutput,
	input: unknown,
	output: unknown,
) {
	const model = await toModelOutput?.({ toolCallId: "", input, output });
	if (!model)
		return [text(typeof output === "string" ? output : JSON.stringify(output))];
	if (model.type !== "content")
		throw new Error(`MCP can't carry a ${model.type} tool result`);
	return Promise.all(model.value.map(mcpPart));
}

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
		if (!tool) return toolError(`${params.name} is not an OpenSlop tool.`);
		const input = params.arguments ?? {};
		const outcome = await tool.run(input, ctx);
		return outcome.ok
			? { content: await mcpContent(tool.toModelOutput, input, outcome.output) }
			: toolError(outcome.errorText);
	});
	const transport = new WebStandardStreamableHTTPServerTransport({
		sessionIdGenerator: undefined,
		enableJsonResponse: true,
	});
	await server.connect(transport);
	return transport.handleRequest(request);
}
