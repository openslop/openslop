import { describe, expect, it, vi } from "vitest";

import { BaseProvider, chargedUsd } from "../base";
import type { BundleFile } from "@/lib/api/bundle-store";
import { spyBundleStore } from "./_bundle-store";

type TestParams = { prompt: string };
type TestRawResult = { data: string; costUsd: number };

class TestProvider extends BaseProvider<TestParams, TestRawResult> {
	protected readonly blobConfig = { type: "test", provider: "mock" };
	generateFn = vi.fn<(params: TestParams) => Promise<TestRawResult>>();

	async validate() {
		return { ok: true as const };
	}

	protected toFiles(r: TestRawResult): BundleFile[] {
		return [
			{
				key: "output",
				filename: "out.bin",
				data: r.data,
				contentType: "application/octet-stream",
			},
		];
	}

	protected async _generate(params: TestParams): Promise<TestRawResult> {
		return this.generateFn(params);
	}
}

describe("BaseProvider", () => {
	const { upload } = spyBundleStore();

	it("carries the vendor's charge on an upload error, with its reason", async () => {
		const provider = new TestProvider();
		provider.generateFn.mockResolvedValue({ data: "ok", costUsd: 0.01 });
		const failure = new Error("upload failed");
		upload.mockRejectedValueOnce(failure);

		const error = await provider.generate({ prompt: "x" }).catch((e) => e);

		expect(chargedUsd(error)).toBe(0.01);
		expect(error).toMatchObject({ message: "upload failed", cause: failure });
	});
});
