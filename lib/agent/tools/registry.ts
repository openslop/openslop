import type { IconComponent } from "@/components/ui/icon";
import { errorMessage } from "@/lib/errors";
import type { SloppyTools } from "../types";
import type { AgentToolContext } from "./context";
import type { Retention } from "./define-tool";
import { cancelGeneration } from "./cancel-generation";
import { captionMedia } from "./caption-media";
import { duplicateElement } from "./duplicate-element";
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
import { searchVoices } from "./search-voices";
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
export const SLOPPY_TOOLS = {
	load_skill: loadSkill,
	read_script: readScript,
	read_generation: readGeneration,
	read_title: readTitle,
	read_script_settings: readScriptSettings,
	read_template: readTemplate,
	read_video_settings: readVideoSettings,
	edit_script: editScript,
	duplicate_element: duplicateElement,
	write_script: writeScript,
	update_script_settings: updateScriptSettings,
	update_video_settings: updateVideoSettings,
	generate,
	cancel_generation: cancelGeneration,
	wait_for_generation: waitForGeneration,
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
	search_voices: searchVoices,
	list_models: listModels,
	read_model_attributes: readModelAttributes,
	set_default_model: setDefaultModel,
};

export type AgentToolName = keyof typeof SLOPPY_TOOLS;

/** How a call reads in the transcript. */
export type ToolPresentation = { icon: IconComponent; label: string };

const isToolName = (name: string): name is AgentToolName =>
	name in SLOPPY_TOOLS;

/** Null for a tool this build no longer offers, which a stored transcript still holds. */
export function presentToolCall(
	toolName: string,
	input: unknown,
): ToolPresentation | null {
	if (!isToolName(toolName)) return null;
	const { icon, label } = SLOPPY_TOOLS[toolName].present;
	return { icon, label: label(input ?? {}) };
}

export const retentionOf = (toolName: string): Retention =>
	isToolName(toolName) ? SLOPPY_TOOLS[toolName].retention : "always";

export const DRAFTING_TOOLS: ReadonlySet<string> = new Set(
	Object.entries(SLOPPY_TOOLS)
		.filter(([, def]) => def.draftsScript)
		.map(([name]) => name),
);

/** Each tool whose input streams onto the canvas, by name, with the field that holds the OSML. */
export const SCRIPT_STREAM_FIELDS: ReadonlyMap<string, string> = new Map(
	Object.entries(SLOPPY_TOOLS).flatMap(([name, def]) =>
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
		const ran = await SLOPPY_TOOLS[toolName].run(input, ctx);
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
