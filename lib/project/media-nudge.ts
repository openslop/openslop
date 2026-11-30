import { requireMedia, type MediaItem } from "./media";

/** A library file attached to the message being composed. */
export type MediaAttachment = Pick<MediaItem, "name" | "url">;

/** Names the attached files under the message, so Sloppy can open them with view_media. */
export function withMediaNudge(
	text: string,
	items: readonly MediaAttachment[],
): string {
	if (items.length === 0) return text;
	const attached = items.map((item) => `${item.name} (${item.url})`).join(", ");
	return `${text}\n[Attached from the media library: ${attached}]`;
}

export function resolveMediaAttachments(
	media: MediaItem[],
	urls: readonly string[],
): MediaAttachment[] {
	return urls.map((url) => ({ name: requireMedia(media, url).name, url }));
}
