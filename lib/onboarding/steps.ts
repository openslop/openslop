export type OnboardingMode = "hosted" | "local";

export const KINDS = ["solo", "team", "clients"] as const;

export type Kind = (typeof KINDS)[number];

export const hasStudio = (kind: Kind | undefined) =>
	kind === "team" || kind === "clients";

/** Whose keys run the models: the person's own, or OpenSlop's. */
export type RunChoice = "own-keys" | "openslop";

export type Step =
	| "look"
	| "make"
	| "who"
	| "studio"
	| "run"
	| "setup"
	| "keys"
	| "funds";

/** Local mode has no hosted models, so it goes straight to keys. */
export function stepsFor(
	mode: OnboardingMode,
	{
		kind,
		run,
		hasKeys = true,
	}: { kind?: Kind; run?: RunChoice; hasKeys?: boolean },
): Step[] {
	const ownKeySteps: Step[] = hasKeys ? ["setup", "keys"] : ["setup"];
	if (mode === "local") return ["look", "make", ...ownKeySteps];
	return [
		"look",
		"make",
		"who",
		...(hasStudio(kind) ? (["studio"] as const) : []),
		"run",
		...(run === "own-keys" ? ownKeySteps : []),
		...(run === "openslop" ? (["funds"] as const) : []),
	];
}

/** The step a move lands on, or none once the last one is passed. */
export function stepAfter(steps: Step[], step: Step): Step | undefined {
	return steps[steps.indexOf(step) + 1];
}

export const stepBefore = (steps: Step[], step: Step): Step | undefined =>
	steps[steps.indexOf(step) - 1];
