import type { AuthError, SupabaseClient, User } from "@supabase/supabase-js";
import { createClient } from "@/lib/supabase/server";

// auth-js reports a bad or missing session as a 4xx; a timed-out, throttled, unreachable or failing Auth as 408, 429, 0 or a 5xx.
const TRANSIENT_STATUSES = [408, 429];

const isSignedOut = ({ status = 0 }: AuthError) =>
	status >= 400 && status < 500 && !TRANSIENT_STATUSES.includes(status);

/** Throws when Supabase Auth can't answer, so an outage never reads as signed out. */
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
