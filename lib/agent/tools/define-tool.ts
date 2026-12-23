import type { Tool } from "ai";
import type { z } from "zod";
import type { IconComponent } from "@/components/ui/icon";
import type { AgentToolContext } from "./context";

export type Retention = "always" | "turn" | "latest";

/** A tool's spec plus its executor; specs have no execute because the editor in the browser answers every call. */
export function defineTool<Input, Output>(def: {
	description: string;
	input: z.ZodType<Input>;
	output: z.ZodType<Output>;
	icon: IconComponent;
	/** What the transcript calls the running step. Input arrives as the SDK streams it. */
	label: string | ((input: Partial<Input>) => string);
	toModelOutput?: Tool<Input, Output>["toModelOutput"];
	execute: (input: Input, ctx: AgentToolContext) => Promise<Output>;
	/** How long history keeps the output: always, its own turn, or while it is the latest call of its tool. */
	retention?: Retention;
	/** The call is part of writing the script, so what is rendered from the canvas is mid-change. */
	draftsScript?: true;
	/** The call can change what an element generates from, beyond the script itself. */
	changesInputs?: true;
	/** The input field holding OSML the transport writes onto the canvas while the call streams in. */
	scriptStreamField?: keyof Input & string;
}) {
	const {
		input,
		output,
		execute,
		retention = "always",
		draftsScript,
		changesInputs,
		scriptStreamField,
		icon,
		label,
		...rest
	} = def;
	// Tool's shape is conditional on OUTPUT, which never resolves against a
	// generic; the def parameter above already checks every field against it.
	const spec = {
		...rest,
		inputSchema: input,
		outputSchema: output,
	} as unknown as Tool<Input, Output>;
	const present = {
		icon,
		label:
			typeof label === "function"
				? (partial: unknown) => label(partial as Partial<Input>)
				: () => label,
	};
	const run = async (raw: unknown, ctx: AgentToolContext) => {
		const parsed = input.safeParse(raw);
		return parsed.success
			? { ok: true as const, output: await execute(parsed.data, ctx) }
			: { ok: false as const, error: parsed.error };
	};
	return {
		input,
		run,
		spec,
		retention,
		draftsScript,
		changesInputs,
		scriptStreamField,
		present,
	};
}

/** A tool-result image, handed to the model by URL for the provider to fetch. */
const imagePart = (url: string) => ({
	type: "file" as const,
	mediaType: "image",
	data: { type: "url" as const, url: new URL(url) },
});

/** What a look-at tool hands back: what the model is about to see, then the images. */
export const imageOutput = (text: string, ...urls: string[]) => ({
	type: "content" as const,
	value: [{ type: "text" as const, text }, ...urls.map(imagePart)],
});

export const seconds = (value: number) => `${value.toFixed(1)}s`;
