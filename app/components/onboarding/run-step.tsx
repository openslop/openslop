import type { ReactNode } from "react";
import { Badge } from "@/components/ui/badge";
import {
	FilmSlate,
	Globe,
	Heart,
	History,
	LightningFilled,
	Mic,
	Music,
	RobotFill,
	Volume2,
	Wand2,
	type IconComponent,
} from "@/components/ui/icon";
import { onOptionChange } from "@/components/ui/option-change";
import { RadioCard, RadioGroup } from "@/components/ui/radio-group";
import { KNOWN_AGENT_COUNT } from "@/lib/agent/mcp/agent-logos";
import { openslopOffer, ownKeysOffer } from "@/lib/onboarding/run-offers";
import type { RunChoice } from "@/lib/onboarding/steps";
import { LogoImage } from "../logo-image";
import { ModalityPills } from "../models/modality-pills";
import { ProviderIcon } from "../models/provider-icon";
import { FloatingCard } from "./answer-card";
import { StepFrame, type StepNav } from "./step-frame";

const OWN_KEYS = ownKeysOffer();
const OPENSLOP = openslopOffer();

const FEATURES: [IconComponent, string, string][] = [
	[Heart, "Free to use", "The whole workflow, open source"],
	[LightningFilled, "Picks the model", "Routes each shot to the best one"],
	[Wand2, "Writes every prompt", "Skills tuned for each model"],
	[FilmSlate, "Edits and cuts", "Assembles the final video for you"],
	[Music, "Music on the beat", "Scored to your video's cuts"],
	[Mic, "Human voices", "Top-quality, natural speech"],
	[Volume2, "Sound effects", "For every scene"],
	[History, "Every version kept", "Compare takes side by side"],
	[RobotFill, "Sloppy, your copilot", "Writes and changes the script"],
	[
		Globe,
		`Works in ${KNOWN_AGENT_COUNT} AI agents`,
		"Claude, ChatGPT, Cursor and more",
	],
];

const RUN_CHOICES: { value: RunChoice }[] = [
	{ value: "own-keys" },
	{ value: "openslop" },
];

export function RunStep({
	nav,
	run,
	onChange,
}: {
	nav: StepNav;
	run?: RunChoice;
	onChange: (run: RunChoice) => void;
}) {
	return (
		<StepFrame
			nav={nav}
			title="How do you want to run it?"
			subtitle="Same app, same features. Switch anytime."
			canContinue={run !== undefined}
			panel={<EitherWay />}
		>
			<RadioGroup
				aria-label="How do you want to run it?"
				value={run ?? ""}
				onValueChange={onOptionChange(RUN_CHOICES, onChange)}
				className="grid-cols-1 sm:grid-cols-2"
			>
				<RunCard
					value="own-keys"
					kicker="Free forever"
					title="Your own keys"
					setup="Connect providers"
					cost="Free forever"
					models={`${OWN_KEYS.modelCount} models`}
					from={OWN_KEYS.providers.map((provider) => (
						<ProviderIcon key={provider} provider={provider} />
					))}
					makes={<ModalityPills modalities={OWN_KEYS.types} />}
				/>
				<RunCard
					value="openslop"
					kicker="No setup"
					title="OpenSlop keys"
					setup="Nothing to connect"
					cost="No subscription"
					models={`${OPENSLOP.modelCount} hand-picked`}
					from={OPENSLOP.makers.map(({ brand, logo }) => (
						<LogoImage key={brand} logo={logo} alt={brand} size={16} />
					))}
					makes={<ModalityPills modalities={OPENSLOP.types} />}
				/>
			</RadioGroup>
		</StepFrame>
	);
}

function RunCard({
	value,
	kicker,
	title,
	setup,
	cost,
	models,
	from,
	makes,
}: {
	value: RunChoice;
	kicker: string;
	title: string;
	setup: string;
	cost: string;
	models: string;
	from: ReactNode;
	makes: ReactNode;
}) {
	return (
		<RadioCard value={value} className="gap-4">
			<span className="flex flex-col items-start gap-1.5">
				<Badge variant="muted">{kicker}</Badge>
				<span className="text-body font-medium text-foreground">{title}</span>
			</span>
			<dl className="grid grid-cols-[4rem_minmax(0,1fr)] items-center gap-x-2 gap-y-2.5 text-label">
				<Fact term="Setup">{setup}</Fact>
				<Fact term="Cost">{cost}</Fact>
				<Fact term="Models">{models}</Fact>
				<Fact term="From">
					<span className="flex flex-wrap items-center gap-1.5">{from}</span>
				</Fact>
				<Fact term="Makes">{makes}</Fact>
			</dl>
		</RadioCard>
	);
}

function Fact({ term, children }: { term: string; children: ReactNode }) {
	return (
		<>
			<dt className="text-muted-foreground">{term}</dt>
			<dd className="font-medium text-foreground">{children}</dd>
		</>
	);
}

function EitherWay() {
	return (
		<FloatingCard className="w-full max-w-110 flex-col gap-4 p-4">
			<div className="flex flex-col gap-0.5">
				<p className="text-body font-medium text-foreground">
					Either way, you get
				</p>
				<p className="text-label text-muted-foreground">
					Everything OpenSlop does, on any plan.
				</p>
			</div>
			<ul className="grid grid-cols-2 gap-x-5 gap-y-3.5">
				{FEATURES.map(([Icon, title, line]) => (
					<li key={title} className="flex gap-2">
						<Icon className="mt-0.5 text-muted-foreground" />
						<span className="flex flex-col">
							<span className="text-label font-medium text-foreground">
								{title}
							</span>
							<span className="text-label-xs text-muted-foreground">
								{line}
							</span>
						</span>
					</li>
				))}
			</ul>
		</FloatingCard>
	);
}
