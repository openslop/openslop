"use client";

import mapValues from "lodash/mapValues";
import { useEffect, useState } from "react";
import { useSlateSelector } from "slate-react";
import { getTrimEnd } from "@/lib/canvas/element-attributes";
import { getContentElements, previousVisual } from "@/lib/canvas/scenes";
import type { GeneratableElement } from "@/lib/canvas/types";
import { previewFrames } from "@/lib/connectors/video/capture-frames";
import { FRAMES, type FrameKey } from "@/lib/connectors/video/start-frame";
import { useQueueSelector } from "@/lib/generation/generation-queue-provider";

export type PreviousPictures =
	| { kind: "loading" }
	| { kind: "empty"; reason: string }
	| { kind: "ready"; pictures: { name: string; url: string }[] };

type DecodedFrames =
	| { kind: "decoding" }
	| { kind: "failed" }
	| { kind: "decoded"; urls: Record<FrameKey, string> };

const DECODING: DecodedFrames = { kind: "decoding" };

function useDecodedFrames(
	videoUrl: string | undefined,
	endSec: number | undefined,
) {
	const [decoded, setDecoded] = useState<DecodedFrames>(DECODING);
	useEffect(() => {
		if (!videoUrl) return;
		let urls: string[] = [];
		let cancelled = false;
		previewFrames(videoUrl, endSec).then(
			(jpegs) => {
				if (cancelled) return;
				const frameUrls = mapValues(jpegs, (jpeg) => URL.createObjectURL(jpeg));
				urls = Object.values(frameUrls);
				setDecoded({ kind: "decoded", urls: frameUrls });
			},
			// A preview that cannot decode says so; generating still fails loudly.
			() => !cancelled && setDecoded({ kind: "failed" }),
		);
		return () => {
			cancelled = true;
			urls.forEach((url) => URL.revokeObjectURL(url));
			setDecoded(DECODING);
		};
	}, [videoUrl, endSec]);
	return decoded;
}

function usePreviousResult(element: GeneratableElement) {
	const source = useSlateSelector((editor) =>
		previousVisual(getContentElements(editor.children), element.id),
	);
	const result = useQueueSelector((q) =>
		source ? q.getResult(source.id) : undefined,
	);
	return { source, result };
}

/** How many pictures the previous scene gives for `frames`, known without decoding them. */
export function usePreviousPictureCount(
	element: GeneratableElement,
	frames: readonly FrameKey[],
): number {
	const { result } = usePreviousResult(element);
	if (result?.imageUrl) return 1;
	return result?.videoUrl ? frames.length : 0;
}

export function usePreviousPictures(
	element: GeneratableElement,
	frames: readonly FrameKey[],
): PreviousPictures {
	const { source, result } = usePreviousResult(element);
	const decoded = useDecodedFrames(
		result?.videoUrl,
		source && getTrimEnd(source),
	);

	if (!source)
		return { kind: "empty", reason: "Nothing comes before this video" };
	if (result?.imageUrl)
		return {
			kind: "ready",
			pictures: [{ name: "Picture", url: result.imageUrl }],
		};
	if (!result?.videoUrl)
		return { kind: "empty", reason: "The previous scene hasn't generated" };
	if (decoded.kind === "decoding") return { kind: "loading" };
	if (decoded.kind === "failed")
		return { kind: "empty", reason: "Couldn't preview the previous scene" };
	return {
		kind: "ready",
		pictures: frames.map((frame) => ({
			name: FRAMES[frame].name,
			url: decoded.urls[frame],
		})),
	};
}
