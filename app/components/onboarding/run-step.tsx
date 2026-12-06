import type { ReactNode } from "react";
import { Badge } from "@/components/ui/badge";
import {
	CheckCircle,
	Coin2,
	FilmSlate,
	Globe,
	Heart,
	History,
	Key,
	LayersPlus,
	LightningFilled,
	Mic,
	Music,
	RobotFill,
	Shield,
	Tag,
	Timer,
	Volume2,
	Wand2,
	type IconComponent,
} from "@/components/ui/icon";
import { onOptionChange } from "@/components/ui/option-change";
import { RadioCard, RadioGroup } from "@/components/ui/radio-group";
import { KNOWN_AGENT_COUNT } from "@/lib/agent/mcp/agent-logos";
import { openslopMakers, ownKeyProviders } from "@/lib/onboarding/run-offers";
import type { RunChoice } from "@/lib/onboarding/steps";
import { LogoImage } from "../logo-image";
import { ProviderIcon } from "../models/provider-icon";
import OpenSlopLogo from "../open-slop-logo";
import { FloatingCard } from "./answer-card";
import { StepFrame, type StepNav } from "./step-frame";

const PROVIDERS = ownKeyProviders();
const MAKERS = openslopMakers();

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
					badge="Free forever"
					icon={<Key />}
					title="Your own keys"
					setup={<Fact icon={<Timer />}>A few minutes</Fact>}
					cost={<Fact icon={<Coin2 />}>At provider cost</Fact>}
					plans={<Fact icon={<LayersPlus />}>One per provider</Fact>}
					models={PROVIDERS.map((provider) => (
						<ProviderIcon key={provider} provider={provider} />
					))}
				/>
				<RunCard
					value="openslop"
					badge="No setup"
					icon={<OpenSlopLogo className="size-4 shrink-0" />}
					title="Use our keys"
					setup={<Fact icon={<LightningFilled />}>Ready to go</Fact>}
					cost={<Fact icon={<Tag />}>Below provider cost</Fact>}
					plans={<Fact icon={<CheckCircle />}>Just this one</Fact>}
					models={MAKERS.map(({ brand, logo }) => (
						<LogoImage key={brand} logo={logo} alt={brand} size={16} />
					))}
					note={
						<>
							<Shield />
							Transparent pricing. No hidden fees or markups
						</>
					}
				/>
			</RadioGroup>
		</StepFrame>
	);
}

function RunCard({
	value,
	badge,
	icon,
	title,
	setup,
	cost,
	plans,
	models,
	note,
}: {
	value: RunChoice;
	badge: string;
	icon: ReactNode;
	title: string;
	setup: ReactNode;
	cost: ReactNode;
	plans: ReactNode;
	models: ReactNode;
	note?: ReactNode;
}) {
	return (
		<RadioCard value={value} className="gap-4">
			<span className="flex flex-col items-start gap-1.5 pr-6">
				<Badge variant="subtle">{badge}</Badge>
				<span className="flex items-center gap-2 text-foreground">
					{icon}
					<span className="text-body font-medium">{title}</span>
				</span>
			</span>
			<dl className="grid grid-cols-[3.5rem_minmax(0,1fr)] items-center gap-x-2 gap-y-2.5 text-label">
				<dt className="text-muted-foreground">Setup</dt>
				<dd>{setup}</dd>
				<dt className="text-muted-foreground">Pricing</dt>
				<dd>{cost}</dd>
				<dt className="text-muted-foreground">Accounts</dt>
				<dd>{plans}</dd>
				<dt className="text-muted-foreground">Models</dt>
				<dd className="flex flex-wrap items-center gap-1">{models}</dd>
			</dl>
			{note && (
				<span className="mt-auto flex items-center gap-1.5 text-label text-muted-foreground">
					{note}
				</span>
			)}
		</RadioCard>
	);
}

function Fact({ icon, children }: { icon: ReactNode; children: ReactNode }) {
	return (
		<span className="flex items-center gap-1.5 font-medium text-foreground">
			<span className="text-muted-foreground">{icon}</span>
			{children}
		</span>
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
