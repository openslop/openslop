import { createAgentRouteHandler } from "@/lib/api/agent-routes";
import { BYOK } from "@/lib/api/route-families";

export const POST = createAgentRouteHandler(BYOK);
