import { describe, expect, it } from "vitest";

import { BaseProvider, chargedUsd } from "../base";
import { spyBundleStore } from "./_bundle-store";

class TestProvider extends BaseProvider {
	protected readonly blobConfig = { type: "test", provider: "mock" };

	async validate() {
		return { ok: true as const };
	}

	protected toFiles() {
		return [];
	}

	protected async _generate() {
		return { costUsd: 0.01 };
	}
}

describe("BaseProvider", () => {
	const { upload } = spyBundleStore();

	it("carries the vendor's charge on an upload error, with its reason", async () => {
		const failure = new Error("upload failed");
		upload.mockRejectedValueOnce(failure);

		const error = await new TestProvider()
			.generate({ prompt: "x" })
			.catch((e) => e);

		expect(chargedUsd(error)).toBe(0.01);
		expect(error).toMatchObject({ message: "upload failed", cause: failure });
	});
});
