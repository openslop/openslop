import { createAgentRouteHandler } from "@/lib/api/agent-routes";
import { HOSTED } from "@/lib/api/route-families";

export const POST = createAgentRouteHandler(HOSTED);
