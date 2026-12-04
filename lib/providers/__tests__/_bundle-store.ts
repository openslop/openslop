import { beforeEach, vi } from "vitest";
import { BundleStore } from "@/lib/api/bundle-store";
import { blobStore } from "@/lib/blob";

/** An empty store at https://assets.test that echoes every upload back. */
export function spyBundleStore() {
	const load = vi.fn<typeof BundleStore.load>();
	const upload = vi.fn<typeof BundleStore.upload>();
	beforeEach(() => {
		blobStore.url = "https://assets.test";
		load.mockResolvedValue(null);
		upload.mockImplementation(
			async (type, provider, files, metadata, options) => ({
				id: options?.id ?? "drawn",
				type,
				provider,
				result: Object.fromEntries(files.map((f) => [f.key, f.filename])),
				metadata,
			}),
		);
		vi.spyOn(BundleStore, "load").mockImplementation(load);
		vi.spyOn(BundleStore, "upload").mockImplementation(upload);
	});
	return { load, upload };
}
