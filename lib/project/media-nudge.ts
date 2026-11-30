import type { MediaItem } from "./media";

/** Names the attached files still in the library under the message, so Sloppy can open them with view_media. */
export function withMediaNudge(
	text: string,
	media: readonly MediaItem[],
	urls: readonly string[],
): string {
	const attached = media.filter((item) => urls.includes(item.url));
	if (attached.length === 0) return text;
	const names = attached.map((item) => `${item.name} (${item.url})`).join(", ");
	return `${text}\n[Attached from the media library: ${names}]`;
}
