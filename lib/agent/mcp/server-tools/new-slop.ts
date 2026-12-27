import { z } from "zod";
import { insertProject } from "@/lib/project/api";
import { createServiceClient } from "@/lib/supabase/service";
import { defineServerTool } from "./define-server-tool";

export const newSlop = defineServerTool({
	description:
		"Make a new, empty slop (an OpenSlop project) and get its link. Use it whenever the user asks for a new slop or video, even if a project is open, since every other tool works in the project tab opened last. Ask the user to open the link, wait until they say it's open, then carry on.",
	input: z.object({}),
	execute: async (_input, { userId, origin }) => {
		const { id } = await insertProject(createServiceClient(), userId);
		return { url: `${origin}/projects/${id}` };
	},
});
