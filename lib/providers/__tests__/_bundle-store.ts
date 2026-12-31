import { beforeEach, vi } from "vitest";
import { BundleStore, type BundleFileData } from "@/lib/api/bundle-store";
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
	/** A file of the first upload. */
	const uploadedFile = (key: string): BundleFileData => {
		const [, , files] = upload.mock.calls[0];
		const file = files.find((candidate) => candidate.key === key);
		if (!file || !("data" in file))
			throw new Error(`${key} was not uploaded with its data`);
		return file;
	};
	const uploadedCaptions = () =>
		JSON.parse(String(uploadedFile("timestamps").data));
	return { load, upload, uploadedFile, uploadedCaptions };
}
