import {
	isAuthRetryableFetchError,
	type SupabaseClient,
	type User,
} from "@supabase/supabase-js";
import { createClient } from "@/lib/supabase/server";

export async function userOf(
	supabase: SupabaseClient,
	jwt?: string,
): Promise<User | null> {
	const { data, error } = await supabase.auth.getUser(jwt);
	if (isAuthRetryableFetchError(error)) throw error;
	return data.user;
}

/** A token with a `client_id` is an agent's, good only for the MCP endpoint. */
export async function getUser(): Promise<User | null> {
	const supabase = await createClient();
	const user = await userOf(supabase);
	if (!user) return null;
	const { data, error } = await supabase.auth.getClaims();
	if (error) throw error;
	return data?.claims.client_id ? null : user;
}
