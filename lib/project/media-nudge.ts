import type { ReadyMedia } from "./media";

/** Names the given media under the message, so Sloppy knows what it has to work with. */
export function withMediaNudge(
	text: string,
	media: readonly ReadyMedia[],
): string {
	if (media.length === 0) return text;
	const names = media.map((item) => item.name).join(", ");
	return `${text}\n[Attached: ${names}]`;
}
