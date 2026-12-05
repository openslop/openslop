import { dedent } from "@/lib/dedent";
import { z } from "zod";
import { FolderOpen } from "@/components/ui/icon";
import { readyMedia, ReadyMediaSchema } from "@/lib/project/media";
import { defineTool } from "./define-tool";

export const readMedia = defineTool({
	description: dedent`
	  List every image, video and audio file in the project's media library, with its name,
	  kind and URL.
	`,
	input: z.object({}),
	output: z.array(ReadyMediaSchema.omit({ state: true, captions: true })),
	icon: FolderOpen,
	label: "Reading media",
	execute: async (_input, ctx) =>
		readyMedia(ctx.readProject().media).map(
			({ state: _state, captions: _captions, ...item }) => item,
		),
	retention: "turn",
});
