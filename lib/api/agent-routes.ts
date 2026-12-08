import { parseSloppyMessage } from "@/lib/agent/messages";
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
		schema: agentTurnSchema(family.model("llm")),
		label: "Sloppy turn",
		handle: withOwnedProject(async ({ user, input }) => {
			const message = await parseSloppyMessage(input.message);
			if (!message) return badRequest("message is not a Sloppy message");
			const opened = await openConversation(
				input.conversationId,
				input.projectId,
				user.id,
			);
			if (!opened) return notFound();
			const recordSpend = await family.openSpend(user.id, input);
			const { id, efforts } = modelEntry("llm", input);
			return streamAgentTurn({
				...input,
				message,
				userId: user.id,
				recordSpend,
				llm: () => family.providerFor(user.id, "llm", input),
				model: id,
				effort: effortFor(efforts, input.effort),
			});
		}),
	});
