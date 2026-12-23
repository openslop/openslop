"use client";

import { useMediaValue } from "./use-media-value";

type Media = HTMLMediaElement | HTMLImageElement;

const SETTLE_EVENTS = ["load", "loadedmetadata", "error", "emptied"] as const;

const isSettled = (media: Media) =>
	media instanceof HTMLImageElement
		? media.complete
		: media.error !== null ||
			media.readyState >= HTMLMediaElement.HAVE_METADATA;

/**
 * Whether media has loaded (its metadata, for audio and video) or failed,
 * read from the element itself so a load that finished before hydration
 * still counts.
 */
export function useMediaSettled(media: Media | null): boolean {
	return useMediaValue(media, SETTLE_EVENTS, isSettled, false);
}
