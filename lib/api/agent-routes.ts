import { parseSloppyMessage } from "@/lib/agent/messages";
import { modelEntry } from "@/lib/connectors/models";
import { effortFor } from "@/lib/connectors/llm/effort";
import type { ModelRef } from "@/lib/connectors/types";
import { agentTurnSchema, streamAgentTurn } from "./agent-turn";
import { withOwnedProject } from "./with-owned-project";
import { badRequest } from "./response";
import type { RouteFamily } from "./route-families";

export const createAgentRouteHandler = <TPicked extends ModelRef>(
	family: RouteFamily<TPicked>,
) =>
	family.createHandler({
		schema: agentTurnSchema(family.model("text")),
		label: "Sloppy turn",
		handle: withOwnedProject(async ({ user, input }) => {
			const message = await parseSloppyMessage(input.message);
			if (!message) return badRequest("message is not a Sloppy message");
			const recordSpend = await family.openSpend(user.id, input);
			const { id, efforts } = modelEntry("text", input);
			return streamAgentTurn({
				...input,
				message,
				userId: user.id,
				recordSpend,
				llm: () => family.providerFor(user.id, "text", input),
				model: id,
				effort: effortFor(efforts, input.effort),
			});
		}),
	});
