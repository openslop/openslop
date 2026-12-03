// Public Vercel Blob store hosting committed mock/template fixtures. Kept as a
// literal (not NEXT_PUBLIC_BLOB_URL) so these fixtures resolve regardless of env.
export const BLOB_BASE_URL =
	"https://mqzeech9ugknls54.public.blob.vercel-storage.com";

/** Only the plain characters our paths use, so a stored URL can't end a CSS `url()` early. */
const STORED_PATH = /^\/assets\/[\w./?=&%-]+$/;

export const blobStore = {
	url: process.env.NEXT_PUBLIC_BLOB_URL ?? "",

	/** Whether `url` points into our own store, or the fixtures store, so it is safe to fetch server side. */
	holds(url: string): boolean {
		return [blobStore.url, BLOB_BASE_URL].some(
			(base) =>
				url.startsWith(base) && STORED_PATH.test(url.slice(base.length)),
		);
	},
};
