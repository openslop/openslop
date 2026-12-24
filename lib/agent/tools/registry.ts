import type { IconComponent } from "@/components/ui/icon";
import { errorMessage } from "@/lib/errors";
import type { SloppyTools } from "../types";
import type { AgentToolContext } from "./context";
import type { Retention } from "./define-tool";
import { captionMedia } from "./caption-media";
import { estimateSpeechLengths } from "./estimate-speech-lengths";
import { estimateTotalLength } from "./estimate-total-length";
import { editScript } from "./edit-script";
import { fitDurations } from "./fit-durations";
import { generate } from "./generate";
import { generateCaptions } from "./generate-captions";
import { listModels } from "./list-models";
import { loadSkill } from "./load-skill";
import { readMedia } from "./read-media";
import { readGeneration } from "./read-generation";
import { readModelAttributes } from "./read-model-attributes";
import { readScript } from "./read-script";
import { readScriptSettings } from "./read-script-settings";
import { readTemplate } from "./read-template";
import { readTitle } from "./read-title";
import { readVideoSettings } from "./read-video-settings";
import { viewMedia } from "./view-media";
import { setDefaultModel } from "./set-default-model";
import { setElementResult } from "./set-element-result";
import { setTitle } from "./set-title";
import { updateScriptSettings } from "./update-script-settings";
import { updateVideoSettings } from "./update-video-settings";
import { viewResult } from "./view-result";
import { waitForGeneration } from "./wait-for-generation";
import { writeScript } from "./write-script";

/** Registration is the contract: one entry is a tool's whole definition. */
const SHARED_TOOLS = {
	load_skill: loadSkill,
	read_script: readScript,
	read_generation: readGeneration,
	read_title: readTitle,
	read_script_settings: readScriptSettings,
	read_template: readTemplate,
	read_video_settings: readVideoSettings,
	edit_script: editScript,
	write_script: writeScript,
	update_script_settings: updateScriptSettings,
	update_video_settings: updateVideoSettings,
	generate,
	generate_captions: generateCaptions,
	caption_media: captionMedia,
	view_result: viewResult,
	read_media: readMedia,
	view_media: viewMedia,
	set_element_result: setElementResult,
	estimate_total_length: estimateTotalLength,
	estimate_speech_lengths: estimateSpeechLengths,
	fit_durations: fitDurations,
	set_title: setTitle,
	list_models: listModels,
	read_model_attributes: readModelAttributes,
	set_default_model: setDefaultModel,
};

/** Sloppy is sent a recap when a generation finishes; an agent over MCP can only wait on a call. */
const MCP_ONLY_TOOLS = { wait_for_generation: waitForGeneration };

const TOOLS = { ...SHARED_TOOLS, ...MCP_ONLY_TOOLS };

export type AgentToolName = keyof typeof SHARED_TOOLS;

/** What a model is offered: every tool's spec, none with an executor. */
const specsOf = <Tools extends Record<string, { spec: unknown }>>(
	tools: Tools,
) =>
	Object.fromEntries(
		Object.entries(tools).map(([name, { spec }]) => [name, spec]),
	) as { [Name in keyof Tools]: Tools[Name]["spec"] };

export const SLOPPY_TOOLS = specsOf(SHARED_TOOLS);
export const MCP_TOOLS = specsOf(TOOLS);

/** How a call reads in the transcript. */
export type ToolPresentation = { icon: IconComponent; label: string };

const isToolName = (name: string): name is keyof typeof TOOLS => name in TOOLS;

/** Null for a tool this build no longer offers, which a stored transcript still holds. */
export function presentToolCall(
	toolName: string,
	input: unknown,
): ToolPresentation | null {
	if (!isToolName(toolName)) return null;
	const { icon, label } = TOOLS[toolName].present;
	return { icon, label: label(input ?? {}) };
}

export const retentionOf = (toolName: string): Retention =>
	isToolName(toolName) ? TOOLS[toolName].retention : "always";

export const DRAFTING_TOOLS: ReadonlySet<string> = new Set(
	Object.entries(TOOLS)
		.filter(([, def]) => def.draftsScript)
		.map(([name]) => name),
);

/** Each tool whose input streams onto the canvas, by name, with the field that holds the OSML. */
export const SCRIPT_STREAM_FIELDS: ReadonlyMap<string, string> = new Map(
	Object.entries(TOOLS).flatMap(([name, def]) =>
		def.scriptStreamField ? [[name, def.scriptStreamField]] : [],
	),
);

/** A failure is reported, not thrown: the model reads it as the next observation. */
export type ToolOutcome =
	| { ok: true; output: SloppyTools[AgentToolName]["output"] }
	| { ok: false; errorText: string };

/**
 * The SDK widens a tool call's name back to `string` on the way to the editor,
 * so the name is read back against the registry and its own tool parses the input.
 */
export async function executeToolCall(
	{ toolName, input }: { toolName: string; input: unknown },
	ctx: AgentToolContext,
): Promise<ToolOutcome> {
	if (!isToolName(toolName)) {
		return { ok: false, errorText: `${toolName} is not a tool.` };
	}

	try {
		const ran = await TOOLS[toolName].run(input, ctx);
		return ran.ok
			? ran
			: {
					ok: false,
					errorText: `${toolName} cannot take that input: ${ran.error.message}`,
				};
	} catch (error) {
		return { ok: false, errorText: errorMessage(error) };
	}
}
