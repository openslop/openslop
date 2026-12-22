import { toastError } from "@/lib/toast-error";

const failureTitle = (media: HTMLMediaElement) =>
	`Could not play ${media instanceof HTMLVideoElement ? "video" : "audio"}`;

/** A play cut short by a pause is normal use, not a failure worth surfacing. */
export function startPlayback(media: HTMLMediaElement): void {
	media.play().catch((error: unknown) => {
		if (error instanceof DOMException && error.name === "AbortError") return;
		toastError(error, failureTitle(media));
	});
}

/** A source that fails mid-play leaves the element unpaused. */
export function stopFailedPlayback(media: HTMLMediaElement): void {
	if (media.paused) return;
	media.pause();
	toastError(
		media.error?.message || "the file stopped loading",
		failureTitle(media),
	);
}
