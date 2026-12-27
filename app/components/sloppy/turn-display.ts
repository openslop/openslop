import compact from "lodash/compact";
import { plural } from "@/lib/format";
import type { StepPart } from "@/lib/agent/step-runs";
import type { SloppyMetadata } from "@/lib/agent/types";

export const WAIT_FOR_SLOPPY = "Wait for Sloppy to finish";

/** "1m 12s", or "12s" under a minute. */
export function formatDuration(seconds: number): string {
	const whole = Math.ceil(seconds);
	const minutes = Math.floor(whole / 60);
	const rest = whole % 60;
	return minutes > 0 ? `${minutes}m ${rest}s` : `${rest}s`;
}

export function runLabel(steps: StepPart[], seconds?: number): string {
	return compact([
		seconds === undefined ? "Worked" : `Worked ${formatDuration(seconds)}`,
		`${steps.length} ${plural(steps.length, "step")}`,
		steps.some((step) => step.state === "output-error") && "failed",
	]).join(" · ");
}

/** A run that opens the turn counts from the turn's start, as its working status did; a run cut off ends with the turn. */
export function runSeconds(
	metadata: SloppyMetadata | undefined,
	index: number,
	opensTurn: boolean,
): number | undefined {
	const run = metadata?.runs?.[index];
	if (!metadata || !run) return undefined;
	const start = opensTurn ? metadata.startedAt : run.startedAt;
	const end = run.endedAt ?? metadata.endedAt;
	if (start === undefined || end === undefined) return undefined;
	return (end - start) / 1000;
}

export function workedSeconds(
	metadata: SloppyMetadata | undefined,
): number | undefined {
	if (metadata?.startedAt === undefined || metadata.endedAt === undefined)
		return undefined;
	return (metadata.endedAt - metadata.startedAt) / 1000;
}

const LONG_REASONING = 600;

/** Opening is a live-streaming affordance, so a restored thought stays shut whatever state it was stored in. */
export function reasoningOpen(
	live: boolean,
	superseded: boolean,
	text: string,
): boolean {
	return live && !superseded && text.length <= LONG_REASONING;
}
