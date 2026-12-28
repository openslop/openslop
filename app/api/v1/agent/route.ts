import { createAgentRouteHandler } from "@/lib/api/agent-routes";
import { HOSTED } from "@/lib/api/route-families";

// A long script streams from one request, past the 300 s Vercel allows by default.
export const maxDuration = 800;

export const POST = createAgentRouteHandler(HOSTED);
