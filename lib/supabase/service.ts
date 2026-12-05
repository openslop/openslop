import "server-only";
import memoize from "lodash/memoize";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { requiredEnv } from "@/lib/env";
import { supabaseUrl } from "./env";

// Admin client for server-side writes that bypass RLS.
export const createServiceClient = memoize(
	(): SupabaseClient =>
		createClient(
			supabaseUrl(),
			requiredEnv("SUPABASE_SECRET_KEY", process.env.SUPABASE_SECRET_KEY),
			{ auth: { autoRefreshToken: false, persistSession: false } },
		),
);
