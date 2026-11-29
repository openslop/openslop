import { NextResponse } from "next/server";

export function GET() {
	return NextResponse.json(
		// Next stamps it per build and Vercel per deploy; unset in local dev.
		{ deploymentId: process.env.NEXT_DEPLOYMENT_ID || null },
		{ headers: { "Cache-Control": "no-store" } },
	);
}
