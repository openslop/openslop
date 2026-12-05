"use client";

import { readyMedia, type ReadyMedia } from "./media";
import { useProject } from "./use-project";

export const useReadyMedia = (): ReadyMedia[] =>
	readyMedia(useProject((state) => state.media));
