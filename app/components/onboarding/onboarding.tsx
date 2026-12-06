"use client";

import { useRef, useState } from "react";
import xor from "lodash/xor";
import { useRouter } from "next/navigation";
import { TooltipProvider } from "@/components/ui/tooltip";
import { groupModels, modelGroup } from "@/lib/connectors/model-groups";
import { listModels, type ConnectorModels } from "@/lib/connectors/models";
import { isByokProvider } from "@/lib/connectors/provider-catalog";
import type { MediaSwitches, SetupMedia } from "@/lib/onboarding/media-needs";
import { mediaSetup } from "@/lib/onboarding/media-setup";
import type { OwnKeyModel } from "@/lib/onboarding/model-choice";
import type { Studio } from "@/lib/onboarding/onboarding";
import {
	stepAfter,
	stepBefore,
	stepsFor,
	hasStudio,
	type Kind,
	type OnboardingMode,
	type RunChoice,
	type Step,
} from "@/lib/onboarding/steps";
import { videoTypesFor } from "@/lib/onboarding/video-types";
import { sleep } from "@/lib/utils";
import { createProject } from "@/lib/project/api";
import { toastError } from "@/lib/toast-error";
import { useAccount } from "@/lib/user/use-account";
import UserProfile from "../user-profile";
import { AnimatedMark } from "./animated-mark";
import { FundsStep } from "./funds-step";
import { KeysStep } from "./keys-step";
import { LookStep } from "./look-step";
import { MakeStep } from "./make-step";
import { RunStep } from "./run-step";
import { SetupStep } from "./setup-step";
import type { StepNav } from "./step-frame";
import { StudioStep } from "./studio-step";
import { WelcomeIntro } from "./welcome-intro";
import { WhoStep } from "./who-step";

type Answers = {
	videoTypes: string[];
	kind?: Kind;
	studio: Studio;
	run?: RunChoice;
	switches: MediaSwitches;
	picks: Partial<Record<SetupMedia, OwnKeyModel>>;
};

type Flow = { at: "step"; step: Step } | { at: "finishing" };

const KEY_STORAGE: Record<OnboardingMode, string> = {
	hosted: "Encrypted in your account. Remove anytime.",
	local: "Saved on this computer. Only sent to the provider it's for.",
};

/** Long enough to read, short enough not to wait on. */
const FINISHING_MS = 1600;

export function Onboarding({ mode }: { mode: OnboardingMode }) {
	const router = useRouter();
	const saveOnboarding = useAccount((state) => state.saveOnboarding);
	const setModels = useAccount((state) => state.setModels);
	const [answers, setAnswers] = useState<Answers>({
		videoTypes: [],
		studio: {},
		switches: {},
		picks: {},
	});
	const [flow, setFlow] = useState<Flow>({ at: "step", step: "look" });
	const completionRef = useRef<Promise<string> | null>(null);
	const providerKeys = useAccount((state) => state.providerKeys);
	const setup = mediaSetup({
		...answers,
		connected: providerKeys
			.map(({ provider }) => provider)
			.filter(isByokProvider),
	});
	const steps = stepsFor(mode, answers);
	const ownKeys = mode === "local" || answers.run === "own-keys";

	const answer = (patch: Partial<Answers>) =>
		setAnswers((current) => ({ ...current, ...patch }));

	// Persist models before stamping completedAt so a partial failure never skips own-key setup on reload.
	const saveAnswers = async () => {
		if (ownKeys) {
			const sttMatch = listModels("stt").find(
				(option) =>
					isByokProvider(option.provider) &&
					setup.providers.includes(option.provider),
			);
			await setModels(
				Object.assign(
					{},
					...setup.active.map(
						(media): ConnectorModels =>
							groupModels(modelGroup(media).types, setup.choices[media]),
					),
					sttMatch
						? { stt: { provider: sttMatch.provider, model: sttMatch.model } }
						: {},
				),
			);
		}
		await saveOnboarding({
			completedAt: new Date().toISOString(),
			videoTypes: answers.videoTypes,
			kind: answers.kind,
			studio: hasStudio(answers.kind) ? answers.studio : undefined,
		});
	};

	const complete = (): Promise<string> => {
		if (!completionRef.current) {
			completionRef.current = Promise.all([saveAnswers(), createProject()])
				.then(([, project]) => `/projects/${project.id}`)
				.catch((cause) => {
					completionRef.current = null;
					throw cause;
				});
		}
		return completionRef.current;
	};

	const finish = async (from: Step) => {
		setFlow({ at: "finishing" });
		try {
			const [path] = await Promise.all([complete(), sleep(FINISHING_MS)]);
			router.push(path);
		} catch (cause) {
			toastError(cause, "Could not finish setting up");
			setFlow({ at: "step", step: from });
		}
	};

	if (flow.at === "finishing") return <Finishing />;

	const { step } = flow;
	const go = (next: Step | undefined) =>
		next ? setFlow({ at: "step", step: next }) : void finish(step);
	const back = stepBefore(steps, step);
	const nav: StepNav = {
		index: steps.indexOf(step),
		count: steps.length,
		onBack: back && (() => go(back)),
		onNext: () => go(stepAfter(steps, step)),
	};

	const view = (() => {
		switch (step) {
			case "look":
				return <LookStep nav={nav} />;
			case "make":
				return (
					<MakeStep
						nav={nav}
						picked={answers.videoTypes}
						onToggle={(id) =>
							answer({ videoTypes: xor(answers.videoTypes, [id]) })
						}
					/>
				);
			case "who":
				return (
					<WhoStep
						nav={nav}
						kind={answers.kind}
						onChange={(kind) => answer({ kind })}
					/>
				);
			case "studio":
				return (
					<StudioStep
						nav={nav}
						studio={answers.studio}
						onChange={(studio) => answer({ studio })}
					/>
				);
			case "run":
				return (
					<RunStep
						nav={nav}
						run={answers.run}
						onChange={(run) => answer({ run })}
					/>
				);
			case "setup":
				return (
					<SetupStep
						nav={nav}
						setup={setup}
						forWhat={forWhat(answers.videoTypes)}
						onSwitch={(media, on) =>
							answer({ switches: { ...answers.switches, [media]: on } })
						}
						onChange={(media, model) =>
							answer({ picks: { ...answers.picks, [media]: model } })
						}
					/>
				);
			case "keys":
				return (
					<KeysStep
						nav={nav}
						providers={setup.providers}
						storage={KEY_STORAGE[mode]}
					/>
				);
			case "funds":
				return (
					<FundsStep
						nav={nav}
						returnPath={complete}
						onLater={() => void finish(step)}
					/>
				);
		}
	})();

	return (
		<TooltipProvider>
			<div className="relative min-h-dvh bg-background text-foreground">
				<UserProfile />
				{view}
				<WelcomeIntro />
			</div>
		</TooltipProvider>
	);
}

function forWhat(videoTypes: string[]): string {
	const types = videoTypesFor(videoTypes);
	if (types.length === 1) return types[0].label.toLowerCase();
	if (types.length === 0) return "any video";
	return `${types.length} video types`;
}

function Finishing() {
	return (
		<div
			role="status"
			className="flex min-h-dvh flex-col items-center justify-center gap-4 bg-background text-body text-muted-foreground"
		>
			<AnimatedMark />
			Setting up your first slop…
		</div>
	);
}
