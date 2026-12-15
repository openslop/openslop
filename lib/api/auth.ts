import type { AuthError, SupabaseClient, User } from "@supabase/supabase-js";
import { createClient } from "@/lib/supabase/server";

// auth-js: any 4xx but 408/429 means no session; 0, 408, 429 and 5xx mean Auth can't answer.
const isSignedOut = ({ status = 0 }: AuthError) =>
	status >= 400 && status < 500 && status !== 408 && status !== 429;

export async function userOf(
	supabase: SupabaseClient,
	jwt?: string,
): Promise<User | null> {
	const { data, error } = await supabase.auth.getUser(jwt);
	if (error && !isSignedOut(error)) throw error;
	return data.user;
}

export async function getUser(): Promise<User | null> {
	return userOf(await createClient());
}
