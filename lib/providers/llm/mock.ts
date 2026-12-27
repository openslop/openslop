import type {
	LanguageModelV3Prompt,
	LanguageModelV3StreamPart,
} from "@ai-sdk/provider";
import { MockLanguageModelV3, simulateReadableStream } from "ai/test";
import sampleSize from "lodash/sampleSize";
import type { ValidationResult } from "@/lib/connectors/provider-key";
import { SCENE_MARKER_PATTERN } from "@/lib/canvas/constants";
import { SKILL_NAMES } from "@/lib/agent/skills/registry";
import type { AgentToolName } from "@/lib/agent/tools/registry";
import { animateImageScene } from "@/lib/script/refine/animate-prompt";
import { pickRandom } from "@/lib/utils";
import { MOCK_COST_USD } from "../mock-utils";
import type { AgentModel } from "./agent-model";
import type { LLMProvider } from "./base";
import {
	MOCK_DONE,
	MOCK_QUICK_THOUGHTS,
	MOCK_SCRIPT,
	MOCK_THOUGHT,
	MOCK_TITLE,
} from "./mock-fixtures";

export class MockLLM implements LLMProvider {
	async validate(): Promise<ValidationResult> {
		return { ok: true };
	}

	agentModel(): AgentModel {
		return {
			model: mockAgentModel(),
			providerOptions: {},
			cachedPrefix: {},
			costOf: () => MOCK_COST_USD,
		};
	}
}

/** The first element that says something: a blank canvas still holds an empty one. */
const ELEMENT_ID = /id="([^"]+)"[^>]*>[^<]/;
const IMAGE_ID = /<image[^>]*\bid="([^"]+)"/;

/** What a script reads as between one scene marker and the next. */
const sceneSection = (script: string, scene: number): string =>
	script.split(SCENE_MARKER_PATTERN)[scene] ?? "";

function outputText(output: { type: string; value?: unknown }): string {
	return typeof output.value === "string"
		? output.value
		: JSON.stringify(output.value);
}

function turnToolResults(prompt: LanguageModelV3Prompt): ToolResult[] {
	// An earlier turn's reads describe a canvas that has since been edited.
	const askedAt = prompt.findLastIndex((message) => message.role === "user");
	return prompt
		.slice(askedAt + 1)
		.flatMap((message) => (message.role === "tool" ? message.content : []))
		.flatMap((part) =>
			part.type === "tool-result"
				? [{ toolName: part.toolName, text: outputText(part.output) }]
				: [],
		);
}

/** What the user actually asked for, apart from the prompt around it. */
function lastUserText(prompt: LanguageModelV3Prompt): string {
	const user = prompt.findLast((message) => message.role === "user");
	return (user?.content ?? [])
		.map((part) => (part.type === "text" ? part.text : ""))
		.join("");
}

const isFirstTurn = (prompt: LanguageModelV3Prompt): boolean =>
	prompt.filter((message) => message.role === "user").length === 1;

function streamParts(
	kind: "text" | "reasoning" | "tool-input",
	id: string,
	text: string,
	start: { toolName?: string } = {},
): LanguageModelV3StreamPart[] {
	return [
		{ type: `${kind}-start`, id, ...start },
		...text
			.split(/(?<= )/)
			.map((delta) => ({ type: `${kind}-delta` as const, id, delta })),
		{ type: `${kind}-end`, id },
	] as LanguageModelV3StreamPart[];
}

type ToolResult = { toolName: string; text: string };

type MockStep = { say?: string; toolName?: AgentToolName; input?: unknown };

const READ_SCRIPT: MockStep = { toolName: "read_script", input: {} };

const NO_INPUT = () => ({});
/** Read-only calls a real turn makes to look around before it acts. */
const LOOKS: { toolName: AgentToolName; input: () => unknown }[] = [
	{ toolName: "read_media", input: NO_INPUT },
	{ toolName: "read_script_settings", input: NO_INPUT },
	{ toolName: "read_video_settings", input: NO_INPUT },
	{ toolName: "read_title", input: NO_INPUT },
	{ toolName: "list_models", input: NO_INPUT },
	{ toolName: "estimate_total_length", input: NO_INPUT },
	{ toolName: "estimate_speech_lengths", input: NO_INPUT },
	{
		toolName: "load_skill",
		input: () => ({
			names: sampleSize(SKILL_NAMES, 1 + Math.floor(Math.random() * 6)),
		}),
	},
];
const LOOK_NAMES = new Set<string>(LOOKS.map(({ toolName }) => toolName));
const LOOK_CHANCE = 0.6;
const LOOKS_IN_A_ROW = 3;

/** Each look at most once a turn, so the looking always runs out. */
function lookAround(results: ToolResult[]): MockStep | undefined {
	const trailingLooks = results.slice(
		results.findLastIndex(({ toolName }) => !LOOK_NAMES.has(toolName)) + 1,
	).length;
	if (trailingLooks >= LOOKS_IN_A_ROW || Math.random() >= LOOK_CHANCE) return;
	const seen = new Set(results.map(({ toolName }) => toolName));
	const unseen = LOOKS.filter(({ toolName }) => !seen.has(toolName));
	if (unseen.length === 0) return;
	const { toolName, input } = pickRandom(unseen);
	return { toolName, input: input() };
}

/** A first turn always starts the project; every later turn edits it. */
function afterReading(
	prompt: LanguageModelV3Prompt,
	{ text: script }: ToolResult,
): MockStep {
	const scene = animateImageScene(lastUserText(prompt));
	const elementId =
		scene === null
			? ELEMENT_ID.exec(sceneSection(script, 1))?.[1]
			: IMAGE_ID.exec(sceneSection(script, scene))?.[1];

	if (isFirstTurn(prompt) || !elementId)
		return { toolName: "set_title", input: { title: MOCK_TITLE } };

	const ops =
		scene === null
			? [
					{
						op: "set",
						id: elementId,
						text: "A mock edit, from the agent running without an API key.",
					},
				]
			: [
					{
						op: "insert",
						anchor_id: elementId,
						position: "before",
						elements: [
							{
								type: "video",
								text: "Shot 1: Slow cinematic push-in, the light shifting gently across the frame.",
							},
						],
					},
					{ op: "remove", id: elementId },
				];
	return { toolName: "edit_script", input: { ops } };
}

type NextStep = (last: ToolResult) => MockStep;

const FIT_DURATIONS: MockStep = { toolName: "fit_durations", input: {} };

const FINISH: MockStep = { say: MOCK_DONE };

const waitForQueued = ({ text }: ToolResult): MockStep => {
	const { queued } = JSON.parse(text);
	return queued.length > 0
		? { toolName: "wait_for_generation", input: { ids: queued } }
		: FINISH;
};

/** A new project is named, then written with its assets; a written or edited script is fitted, then generated in YOLO mode. */
const NEXT_STEP: Record<string, NextStep> = {
	set_title: () => ({
		say: "Writing the cast and the script now.",
		toolName: "write_script",
		input: { osml: MOCK_SCRIPT },
	}),
	write_script: () => FIT_DURATIONS,
	edit_script: () => FIT_DURATIONS,
	fit_durations: () => ({ toolName: "read_generation", input: {} }),
	read_generation: ({ text }) =>
		text.includes("YOLO mode is on")
			? { toolName: "generate", input: {} }
			: FINISH,
	generate: waitForQueued,
	wait_for_generation: () => FINISH,
} satisfies Partial<Record<AgentToolName, NextStep>>;

function mockCall(
	prompt: LanguageModelV3Prompt,
	results: ToolResult[],
): MockStep {
	const look = lookAround(results);
	if (look) return look;
	const last = results.findLast(({ toolName }) => !LOOK_NAMES.has(toolName));
	// The canvas is never in the prompt, so a turn reads it before anything else.
	if (!last) return READ_SCRIPT;
	return NEXT_STEP[last.toolName]?.(last) ?? afterReading(prompt, last);
}

/** A turn thinks hard before its first step, and only now and then after that. */
const mockThought = (results: ToolResult[]): string | undefined =>
	results.length === 0
		? MOCK_THOUGHT
		: Math.random() < 0.4
			? pickRandom(MOCK_QUICK_THOUGHTS)
			: undefined;

/**
 * A language model rather than a short-circuit in the route, so the whole agent
 * path runs unchanged without an API key.
 */
function mockAgentModel() {
	return new MockLanguageModelV3({
		doStream: async ({ prompt }) => {
			const results = turnToolResults(prompt);
			const { say, toolName, input } = mockCall(prompt, results);
			const reasoning = mockThought(results);
			const toolCallId = `mock-${toolName}-${results.length}`;
			const toolInput = JSON.stringify(input);
			const chunks: LanguageModelV3StreamPart[] = [
				{ type: "stream-start", warnings: [] },
				...(reasoning ? streamParts("reasoning", "r0", reasoning) : []),
				...(say ? streamParts("text", "t0", say) : []),
				...(toolName
					? ([
							...streamParts("tool-input", toolCallId, toolInput, { toolName }),
							{ type: "tool-call", toolCallId, toolName, input: toolInput },
						] as LanguageModelV3StreamPart[])
					: []),
				{
					type: "finish",
					finishReason: toolName
						? { unified: "tool-calls", raw: "tool_use" }
						: { unified: "stop", raw: "end_turn" },
					usage: {
						inputTokens: { total: 0, noCache: 0, cacheRead: 0, cacheWrite: 0 },
						outputTokens: { total: 0, text: 0, reasoning: 0 },
					},
				},
			];
			return {
				stream: simulateReadableStream({
					chunks,
					chunkDelayInMs: 50,
					initialDelayInMs: 200,
				}),
			};
		},
	});
}
