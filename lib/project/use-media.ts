"use client";

import { readyMedia, type ReadyMedia } from "./media";
import { useProject } from "./use-project";

/** The project's usable media: everything in it but the failed generations. */
export const useMedia = (): ReadyMedia[] =>
	readyMedia(useProject((state) => state.media));
