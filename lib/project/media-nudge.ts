import type { MediaItem } from "./media";

/** Names the given media under the message, so Sloppy knows what it has to work with. */
export function withMediaNudge(
	text: string,
	media: readonly MediaItem[],
): string {
	if (media.length === 0) return text;
	const names = media.map((item) => `${item.name} (${item.url})`).join(", ");
	return `${text}\n[Attached from the media library: ${names}]`;
}
