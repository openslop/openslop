import type { VideoPoll, VideoProvider } from "./base";
import { BLOB_BASE_URL } from "@/lib/blob";
import type { ValidationResult } from "@/lib/connectors/provider-key";
import { pickRandom } from "@/lib/utils";
import { MOCK_COST_USD, mockDelay } from "../mock-utils";

const BLOB_BASE = `${BLOB_BASE_URL}/assets/video/mock`;

const MOCK_VARIANTS = [
	{ url: `${BLOB_BASE}/1/output.mp4`, durationSec: 174 },
	{ url: `${BLOB_BASE}/2/output.mov`, durationSec: 30 },
	{ url: `${BLOB_BASE}/3/output.webm`, durationSec: 15 },
];

export class MockVideo implements VideoProvider {
	async validate(): Promise<ValidationResult> {
		return { ok: true };
	}

	async submit(): Promise<string> {
		await mockDelay(2000);
		return "mock-job";
	}

	async poll(jobId: string): Promise<VideoPoll> {
		if (Math.random() > 0.7) return { kind: "pending" };
		const { url, durationSec } = pickRandom(MOCK_VARIANTS);
		return {
			kind: "ready",
			asset: {
				id: jobId,
				type: "video",
				provider: "mock",
				result: { video: url },
				metadata: { jobId, durationSec },
			},
			costUsd: MOCK_COST_USD,
		};
	}
}
