import { parseSentMessages } from "@/lib/agent/messages";
import { modelEntry } from "@/lib/connectors/models";
import { effortFor } from "@/lib/connectors/llm/effort";
import type { ModelRef } from "@/lib/connectors/types";
import { agentTurnSchema, streamAgentTurn } from "./agent-turn";
import { openConversation } from "./conversations";
import { withOwnedProject } from "./with-owned-project";
import { badRequest, notFound } from "./response";
import type { RouteFamily } from "./route-families";

export const createAgentRouteHandler = <TPicked extends ModelRef>(
	family: RouteFamily<TPicked>,
) =>
	family.createHandler({
		schema: agentTurnSchema(family.model("text")),
		label: "Sloppy turn",
		handle: withOwnedProject(async ({ user, input }) => {
			const messages = await parseSentMessages(input.messages);
			if (!messages) return badRequest("messages are not Sloppy messages");
			const opened = await openConversation(
				input.conversationId,
				input.projectId,
				user.id,
			);
			if (!opened) return notFound();
			const recordSpend = await family.openSpend(user.id, input);
			const { id, efforts } = modelEntry("text", input);
			return streamAgentTurn({
				...input,
				messages,
				recordSpend,
				llm: () => family.providerFor(user.id, "text", input),
				model: id,
				effort: effortFor(efforts, input.effort),
			});
		}),
	});
