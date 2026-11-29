import { NextResponse } from "next/server";

export function GET() {
	return NextResponse.json(
		// Vercel sets it only with Skew Protection on; unset in local dev.
		{ deploymentId: process.env.NEXT_DEPLOYMENT_ID || null },
		{ headers: { "Cache-Control": "no-store" } },
	);
}
