// Public Vercel Blob store hosting committed mock/template fixtures. Kept as a
// literal (not NEXT_PUBLIC_BLOB_URL) so these fixtures resolve regardless of env.
export const BLOB_BASE_URL =
	"https://mqzeech9ugknls54.public.blob.vercel-storage.com";

export const blobAsset = (
	folder: "template" | "style" | "onboarding",
	name: string,
) => `${BLOB_BASE_URL}/assets/upload/${folder}/${name}`;

const inStore = (url: URL, base: string) => {
	const assets = URL.parse(`${base}/assets/`);
	return (
		assets !== null &&
		url.origin === assets.origin &&
		url.pathname.startsWith(assets.pathname)
	);
};

export const blobStore = {
	url: process.env.NEXT_PUBLIC_BLOB_URL ?? "",

	urls(): string[] {
		return [blobStore.url, BLOB_BASE_URL].filter(Boolean);
	},

	/** Whether `url` points into our own store, or the fixtures store, so it is safe to fetch server side. */
	holds(url: string): boolean {
		const parsed = URL.parse(url);
		return (
			parsed !== null && blobStore.urls().some((base) => inStore(parsed, base))
		);
	},
};
