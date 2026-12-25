"use client";

import { useEffect, useEffectEvent } from "react";
import get from "lodash/get";
import { useSlateStatic } from "slate-react";
import {
	agentChannel,
	ANSWER,
	BridgeCallSchema,
	CALL,
	newestTab,
	type BridgeCall,
	type TabPresence,
} from "@/lib/agent/mcp/bridge";
import { SCRIPT_STREAM_FIELDS } from "@/lib/agent/tools/registry";
import { useAgentTools } from "@/lib/agent/tools/use-agent-tools";
import { errorMessage } from "@/lib/errors";
import { createScriptWriter } from "@/lib/script/script-writer";
import { sleep } from "@/lib/utils";
import { createClient } from "@/lib/supabase/client";
import { useAccount } from "@/lib/user/use-account";
import { useOpenWorkspace } from "../canvas/workspace-context";

/** Under the 60 seconds MCP clients give a call to answer. */
const MAX_WAIT_MS = 50_000;

/** Runs the tool calls the user's own agent makes over MCP on this project, as Sloppy's own calls run. */
export function AgentBridge() {
	const editor = useSlateStatic();
	const runTool = useAgentTools();
	const openWorkspace = useOpenWorkspace();
	const userId = useAccount((state) => state.user.id);

	const run = useEffectEvent(async (call: BridgeCall) => {
		openWorkspace();
		const outcome = await runTool(call, () => sleep(MAX_WAIT_MS));
		const scriptField = SCRIPT_STREAM_FIELDS.get(call.toolName);
		// An MCP call arrives whole, so no stream has written its script yet.
		if (outcome.ok && scriptField)
			createScriptWriter(editor)(get(call.input, scriptField));
		return outcome;
	});

	useEffect(() => {
		const supabase = createClient();
		const tab = crypto.randomUUID();
		const openedAt = Date.now();
		let unmounted = false;
		const channel = supabase
			.channel(agentChannel(userId), {
				config: { private: true, presence: { key: tab } },
			})
			.on("broadcast", { event: CALL }, async ({ payload }) => {
				if (newestTab(channel.presenceState<TabPresence>()) !== tab) return;
				const call = BridgeCallSchema.parse(payload);
				const outcome = await run(call).catch((error: unknown) => ({
					ok: false as const,
					errorText: errorMessage(error),
				}));
				await channel.send({
					type: "broadcast",
					event: ANSWER,
					payload: { id: call.id, outcome },
				});
			});
		void supabase.realtime.setAuth().then(() => {
			if (unmounted) return;
			// Runs again on every reconnect.
			channel.subscribe((status) => {
				if (status === "SUBSCRIBED")
					void channel.track({ openedAt } satisfies TabPresence);
			});
		});
		return () => {
			unmounted = true;
			void supabase.removeChannel(channel);
		};
	}, [userId]);

	return null;
}
