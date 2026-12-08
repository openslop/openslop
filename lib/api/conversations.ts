import { cache } from "react";
import { createClient } from "@/lib/supabase/server";
import {
	parseSloppyMessages,
	settleUnansweredCalls,
} from "@/lib/agent/messages";
import type { SloppyConversation, SloppyMessage } from "@/lib/agent/types";

/** One client per request: `createClient` re-reads cookies and rebuilds an adapter each call. */
const client = cache(createClient);

/** Makes the conversation on its first turn, and says whether it is this user's, in this project. */
export async function openConversation(
	conversationId: string,
	projectId: string,
	userId: string,
): Promise<boolean> {
	const supabase = await client();
	const created = await supabase
		.from("conversations")
		.upsert(
			{ id: conversationId, project_id: projectId, user_id: userId },
			{ onConflict: "id", ignoreDuplicates: true },
		);
	if (created.error) throw created.error;
	const { data, error } = await supabase
		.from("conversations")
		.select("id")
		.eq("id", conversationId)
		.eq("project_id", projectId)
		.eq("user_id", userId)
		.maybeSingle();
	if (error) throw error;
	return data !== null;
}

export async function listConversationMessages(
	conversationId: string,
): Promise<SloppyMessage[]> {
	const supabase = await client();
	const { data, error } = await supabase
		.from("messages")
		.select("message")
		.eq("conversation_id", conversationId)
		.order("seq", { ascending: true });
	if (error) throw error;

	return parseSloppyMessages(data.map((row) => row.message));
}

/** Keyed on the message's own id, so a step rewrites its turn rather than adding one. */
export async function saveConversationMessage(
	conversationId: string,
	message: SloppyMessage,
): Promise<void> {
	const supabase = await client();
	const { error } = await supabase.from("messages").upsert({
		conversation_id: conversationId,
		message_id: message.id,
		role: message.role,
		message,
	});
	if (error) throw error;
}

/**
 * The newest conversation as the panel opens it, or a fresh id when there is
 * none yet. A call the editor never answered is settled, since nothing will
 * answer it now.
 */
export async function loadConversation(
	projectId: string,
	userId: string,
): Promise<SloppyConversation> {
	const supabase = await client();
	const { data, error } = await supabase
		.from("conversations")
		.select("id")
		.eq("project_id", projectId)
		.eq("user_id", userId)
		.order("created_at", { ascending: false })
		.limit(1)
		.maybeSingle();
	if (error) throw error;
	if (!data) return { id: crypto.randomUUID(), messages: [] };
	return {
		id: data.id,
		messages: settleUnansweredCalls(await listConversationMessages(data.id)),
	};
}
