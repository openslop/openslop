import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { logger } from "@/lib/api/logger";

export async function GET(request: Request) {
	const { searchParams, origin } = new URL(request.url);
	const code = searchParams.get("code");
	const next = searchParams.get("next");

	const login = new URL("/login?error=auth_callback_failed", origin);
	if (next) login.searchParams.set("next", next);
	const failed = NextResponse.redirect(login);
	if (!code) {
		logger.error(
			{
				error: searchParams.get("error"),
				description: searchParams.get("error_description"),
			},
			"Auth callback has no code",
		);
		return failed;
	}

	const supabase = await createClient();
	const { error } = await supabase.auth.exchangeCodeForSession(code);
	if (error) {
		logger.error(error, "Auth callback failed");
		return failed;
	}
	const destination = new URL(next ?? "/", origin);
	return NextResponse.redirect(
		destination.origin === origin ? destination : `${origin}/`,
	);
}
