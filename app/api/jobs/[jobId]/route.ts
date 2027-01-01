import { jobCancelHandler, jobPollHandler } from "@/lib/api/asset-routes";

export const GET = jobPollHandler;
export const DELETE = jobCancelHandler;
