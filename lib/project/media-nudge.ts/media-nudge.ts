import { type MediaItem } from "./media";

/** A media library item attached to the message being composed. */
export type MediaAttachment = Pick<MediaItem, "name" | "url">;

/**
 * Appends a short nudge naming the media the user attached to this message,
 * so Sloppy can look each file up with view_media. A message without media
 * is returned unchanged.
 */
export function withMediaNudge(
	text: string,
	items: readonly MediaAttachment[],
): string {
	if (items.length === 0) return text;
	const attached = items
		.map((item) => `${item.name} (${item.url})`)
		.join(", ");
	return `${text}\n[Attached from the media library: ${attached}]`;
}

/**
 * Resolves picked or uploaded URLs to the library names Sloppy should see.
 * A URL missing from the library falls back to its file name, so sending
 * never fails because the library state lagged behind an upload.
 */
export function resolveMediaAttachments(
	media: readonly MediaAttachment[],
	urls: readonly string[],
): MediaAttachment[] {
	return urls.map((url) => ({
		name: media.find((item) => item.url === url)?.name ?? basename(url),
		url,
	}));
}

function basename(url: string): string {
	return url.split("/").pop() || url;
}
