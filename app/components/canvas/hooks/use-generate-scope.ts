import { useCallback, useMemo } from "react";
import type { Editor } from "slate";
import { useSlateStatic } from "slate-react";
import { plural } from "@/lib/format";
import {
	useGenerationQueue,
	useQueueSelector,
} from "@/lib/generation/generation-queue-provider";
import { hasPrompt } from "@/lib/generation/graph";
import { buildNodes } from "@/lib/generation/generation-graph";
import { isNodeStale, needsGeneration } from "@/lib/generation/staleness";
import { useBuildContext } from "@/lib/generation/use-build-context";
import { useLiveNodes } from "@/lib/generation/use-live-nodes";
import type { ContentElement } from "@/lib/canvas/types";
import { useConfirmRun } from "../run-confirm/confirm-run-context";

type PendingStatus = {
	state: "pending";
	/** Elements with no result, or whose result no longer matches its inputs. */
	count: number;
	/** Those that already have a result, so a run redoes them. */
	stale: number;
};

export type GenerateStatus =
	/** Nothing in scope carries a prompt, so there is nothing to generate. */
	| { state: "empty" }
	/** Something in scope has a job under way. */
	| { state: "busy" }
	| { state: "done" }
	| PendingStatus;

export type GenerateScope = {
	status: GenerateStatus;
	/** Queues what is missing or out of date. */
	run: () => void;
	/** Tooltip text: what a click would do. */
	description: string;
};

export type GenerateSubject = "project" | "scene";

/** Button-sized version of {@link describe}. */
export const countPhrase = ({ count, stale }: PendingStatus): string =>
	`${stale === count ? "Regenerate" : "Generate"} ${count} ${plural(count, "element")}`;

function statusOf({
	empty,
	busy,
	count,
	stale,
}: {
	empty: boolean;
	busy: boolean;
	count: number;
	stale: number;
}): GenerateStatus {
	if (empty) return { state: "empty" };
	if (busy) return { state: "busy" };
	if (count === 0) return { state: "done" };
	return { state: "pending", count, stale };
}

function describe(status: GenerateStatus, subject: GenerateSubject): string {
	if (status.state === "empty") return "Nothing to generate right now";
	if (status.state === "busy") return `Generating this ${subject}…`;
	if (status.state === "done")
		return `Everything in this ${subject} is generated`;

	const { count, stale } = status;
	const fresh = count - stale;
	if (stale === 0)
		return `Generate ${fresh} ${plural(fresh, "element")} in this ${subject}`;
	if (fresh === 0)
		return `Regenerate ${stale} stale ${plural(stale, "element")} in this ${subject}`;
	return `Generate ${fresh} ${plural(fresh, "element")} and regenerate ${stale} stale in this ${subject}`;
}

/** The generate control for any slice of the document; memoize `select`. */
export function useGenerateScope(
	select: (editor: Editor) => ContentElement[],
	subject: GenerateSubject,
): GenerateScope {
	const queue = useGenerationQueue();
	const editor = useSlateStatic();
	const buildContext = useBuildContext();
	const confirmRun = useConfirmRun();

	const elements = useCallback(() => select(editor), [select, editor]);
	const live = useLiveNodes(elements);
	const nodes = useMemo(() => live.filter(hasPrompt), [live]);

	const busy = useQueueSelector((q) =>
		nodes.some((node) => q.getJob(node.id) !== null),
	);
	const count = useQueueSelector(
		(q) => nodes.filter((node) => needsGeneration(node, q)).length,
	);
	const stale = useQueueSelector(
		(q) => nodes.filter((node) => isNodeStale(node, q)).length,
	);

	// Built again at the click, for the same reason as a single element's generate.
	const run = () =>
		confirmRun(
			buildNodes(elements(), buildContext()).filter(
				(node) => hasPrompt(node) && needsGeneration(node, queue),
			),
		);

	const status = statusOf({ empty: nodes.length === 0, busy, count, stale });

	return { status, run, description: describe(status, subject) };
}
