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

export async function getUser(): Promise<User | null> {
	return userOf(await createClient());
}
