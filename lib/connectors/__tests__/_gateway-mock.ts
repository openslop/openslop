import { vi, type MockInstance } from "vitest";
import type { BundleResponse } from "@/lib/api/asset-bundle";
import type { JobPoll, JobStatus } from "@/lib/gateway/base";

// One declarative step in a mocked gateway exchange. Use `submitStatus` for
// the POST submission response, `pollStatus`+`result`/`error` for the poll
// response, or `payload` for any other raw json (e.g. AssetBundle.fetchJson).
export type GatewayStep = {
	submitStatus?: JobStatus;
	pollStatus?: JobStatus;
	result?: BundleResponse;
	error?: string;
	costUsd?: number;
	payload?: unknown;
};

const jobId = "job-1";

function stepToResponse(step: GatewayStep): Response {
	if (step.submitStatus !== undefined) {
		return Response.json({ jobId, status: step.submitStatus });
	}
	if (step.pollStatus !== undefined) {
		return Response.json({
			jobId,
			status: step.pollStatus,
			result: step.result ?? null,
			error: step.error ?? null,
			costUsd: step.costUsd ?? null,
		} satisfies JobPoll);
	}
	return Response.json(step.payload);
}

export function mockGatewaySequence(steps: GatewayStep[]): MockInstance {
	const fetch = vi.spyOn(globalThis, "fetch");
	for (const step of steps) {
		fetch.mockResolvedValueOnce(stepToResponse(step));
	}
	return fetch;
}

export function mockGatewaySuccess(response: BundleResponse): MockInstance {
	return mockGatewaySequence([
		{ submitStatus: "pending" },
		{ pollStatus: "completed", result: response },
	]);
}
