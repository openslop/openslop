"use client";

import { createRequiredContext } from "@/lib/components/create-required-context";
import type { GenerationNode } from "@/lib/generation/graph";

/** Queues `roots`, first asking when that would replace results outside them. */
export type ConfirmRun = (roots: GenerationNode[]) => void;

export const [ConfirmRunContext, useConfirmRun] =
	createRequiredContext<ConfirmRun>("ConfirmRunContext");
