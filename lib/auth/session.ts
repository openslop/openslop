import { createClient } from "@/lib/supabase/client";

/** All Supabase sign-in links land back on the OAuth/OTP callback route, carrying the page to return to. */
function callbackUrl(): string {
	const url = new URL("/auth/callback", window.location.origin);
	const next = new URLSearchParams(window.location.search).get("next");
	if (next) url.searchParams.set("next", next);
	return url.href;
}

export type MagicLinkParams = {
	email: string;
	shouldCreateUser?: boolean;
	data?: Record<string, unknown>;
};

export async function sendMagicLink({
	email,
	shouldCreateUser,
	data,
}: MagicLinkParams): Promise<void> {
	const { error } = await createClient().auth.signInWithOtp({
		email,
		options: { emailRedirectTo: callbackUrl(), shouldCreateUser, data },
	});
	if (error?.code === "otp_disabled")
		throw new Error("No account uses this email", { cause: error });
	if (error) throw error;
}

export async function signInWithGoogle(): Promise<void> {
	const { error } = await createClient().auth.signInWithOAuth({
		provider: "google",
		options: { redirectTo: callbackUrl() },
	});
	if (error) throw error;
}

export async function signOut(): Promise<void> {
	const { error } = await createClient().auth.signOut();
	if (error) throw error;
}
