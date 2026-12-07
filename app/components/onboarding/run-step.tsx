import type { ReactNode } from "react";
import { Badge } from "@/components/ui/badge";
import { InfoTip } from "@/components/ui/info-tip";
import {
	CheckCircle,
	Coin2,
	FilmSlate,
	Heart,
	History,
	Key,
	LayersPlus,
	LightningFilled,
	Mcp,
	Mic,
	Music,
	RobotFill,
	Tag,
	Timer,
	Volume2,
	Wand2,
	type IconComponent,
} from "@/components/ui/icon";
import { onOptionChange } from "@/components/ui/option-change";
import { RadioCard, RadioGroup } from "@/components/ui/radio-group";
import {
	KNOWN_AGENT_COUNT,
	KNOWN_AGENT_LOGOS,
} from "@/lib/agent/mcp/agent-logos";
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
	[Heart, "Free to use forever", "The whole workflow, open source"],
	[LightningFilled, "Picks the model", "Routes each shot to the best one"],
	[Wand2, "Writes every prompt", "Skills tuned for each model"],
	[Mic, "Human voices", "Top-quality, natural speech"],
	[Music, "Music on the beat", "Scored to your video's cuts"],
	[Volume2, "Sound effects", "For every scene"],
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
			wide
			title="How do you want to run it?"
			subtitle="Choose whose keys to use. Switch anytime."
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
					info="Use your own AI provider accounts. OpenSlop is free and open source."
					setup={<Fact icon={<Timer />}>A few minutes</Fact>}
					billing={
						<Fact
							icon={<Coin2 />}
							info="OpenSlop is free. We never charge you; you just pay your providers directly."
						>
							Pay providers directly
						</Fact>
					}
					accounts={<Fact icon={<LayersPlus />}>One per provider</Fact>}
					models={PROVIDERS.map((provider) => (
						<ProviderIcon key={provider} provider={provider} />
					))}
				/>
				<RunCard
					value="openslop"
					badge="No setup"
					icon={<OpenSlopLogo className="size-4 shrink-0" />}
					title="Use our keys"
					info="Start generating right away with our provider keys. No extra accounts needed."
					setup={<Fact icon={<LightningFilled />}>Ready to go</Fact>}
					billing={
						<Fact
							icon={<Tag />}
							info="A fraction of the usual cost. Clear pricing with no hidden fees or markups."
						>
							Pay as you go
						</Fact>
					}
					accounts={<Fact icon={<CheckCircle />}>Just this one</Fact>}
					models={MAKERS.map(({ brand, logo }) => (
						<LogoImage key={brand} logo={logo} alt={brand} size={16} />
					))}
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
	info,
	setup,
	billing,
	accounts,
	models,
}: {
	value: RunChoice;
	badge: string;
	icon: ReactNode;
	title: string;
	info: string;
	setup: ReactNode;
	billing: ReactNode;
	accounts: ReactNode;
	models: ReactNode;
}) {
	return (
		<RadioCard value={value} className="gap-4">
			<span className="flex flex-col items-start gap-1.5 pr-6">
				<Badge variant="subtle">{badge}</Badge>
				<span className="flex items-center gap-1.5 text-foreground">
					{icon}
					<span className="text-body font-medium">{title}</span>
					<InfoTip label={info} />
				</span>
			</span>
			<dl className="grid grid-cols-[3.5rem_minmax(0,1fr)] items-center gap-x-2 gap-y-2.5 text-label">
				<dt className="text-muted-foreground">Setup</dt>
				<dd>{setup}</dd>
				<dt className="text-muted-foreground">Billing</dt>
				<dd>{billing}</dd>
				<dt className="text-muted-foreground">Accounts</dt>
				<dd>{accounts}</dd>
				<dt className="text-muted-foreground">Models</dt>
				<dd className="flex flex-wrap items-center gap-1">{models}</dd>
			</dl>
		</RadioCard>
	);
}

function Fact({
	icon,
	info,
	children,
}: {
	icon: ReactNode;
	info?: string;
	children: ReactNode;
}) {
	return (
		<span className="flex items-center gap-1.5 font-medium text-foreground">
			<span className="inline-flex shrink-0 items-center justify-center">
				{icon}
			</span>
			<span>{children}</span>
			{info && <InfoTip label={info} />}
		</span>
	);
}

function EitherWay() {
	return (
		<div className="max-h-[calc(100dvh-4rem)] w-full max-w-116 overflow-y-auto overscroll-contain p-1">
			<div className="flex flex-col gap-2.5">
				<div className="flex flex-col gap-0.5 px-1">
					<p className="text-body font-medium text-foreground">
						Either way, you get
					</p>
					<p className="text-label text-muted-foreground">
						Full access to everything OpenSlop does.
					</p>
				</div>

				<DemoCard
					icon={FilmSlate}
					title="Edits, cuts and multi-track timeline"
					subtitle="Assembles video, speech, music and SFX on the beat"
				>
					<TimelineGraphic />
				</DemoCard>

				<DemoCard
					icon={History}
					title="Every version kept"
					subtitle="Compare takes side by side without losing earlier runs"
				>
					<TakesGraphic />
				</DemoCard>

				<DemoCard
					icon={RobotFill}
					title="Sloppy, your copilot"
					subtitle="Writes scenes, rewrites shots and routes models for you"
				>
					<CopilotGraphic />
				</DemoCard>

				<FloatingCard className="w-full flex-col gap-2.5 p-3">
					<div className="flex items-center gap-2">
						<span className="flex size-6 shrink-0 items-center justify-center rounded-md bg-element-input text-foreground">
							<Mcp size={14} />
						</span>
						<span className="text-label font-medium text-foreground">
							Works with {KNOWN_AGENT_COUNT} AI agents (via MCP)
						</span>
					</div>
					<div className="flex flex-wrap items-center gap-1.5">
						{KNOWN_AGENT_LOGOS.map(({ brand, logo }) => (
							<span
								key={brand}
								title={brand}
								className="flex size-6 items-center justify-center rounded-md bg-element-input"
							>
								<LogoImage logo={logo} alt={brand} size={14} />
							</span>
						))}
					</div>
				</FloatingCard>

				<FloatingCard className="w-full flex-col p-3">
					<ul className="grid grid-cols-2 gap-x-4 gap-y-2.5">
						{FEATURES.map(([Icon, title, line]) => (
							<li key={title} className="flex items-start gap-2">
								<span className="mt-0.5 flex size-6 shrink-0 items-center justify-center rounded-md bg-element-input text-foreground">
									<Icon size={14} />
								</span>
								<span className="flex min-w-0 flex-col">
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
			</div>
		</div>
	);
}

function DemoCard({
	icon: Icon,
	title,
	subtitle,
	children,
}: {
	icon: IconComponent;
	title: string;
	subtitle: string;
	children: ReactNode;
}) {
	return (
		<FloatingCard className="w-full flex-col gap-2.5 p-3">
			<div className="flex items-start gap-2">
				<span className="mt-0.5 flex size-6 shrink-0 items-center justify-center rounded-md bg-element-input text-foreground">
					<Icon size={14} />
				</span>
				<div className="flex min-w-0 flex-col">
					<span className="text-label font-medium text-foreground">
						{title}
					</span>
					<span className="text-label-xs text-muted-foreground">
						{subtitle}
					</span>
				</div>
			</div>
			<div className="hidden overflow-hidden rounded-md bg-element-input p-2 xl:block">
				{children}
			</div>
		</FloatingCard>
	);
}

/** Mini SVG recreation of OpenSlop's multi-track timeline with timecodes, beats, and clips. */
function TimelineGraphic() {
	return (
		<svg
			viewBox="0 0 360 80"
			fill="none"
			aria-hidden="true"
			className="h-auto w-full"
		>
			{/* Timecode ruler */}
			<g className="fill-muted-foreground font-numeric" fontSize="8">
				<text x="6" y="9">
					0:00
				</text>
				<text x="96" y="9">
					0:04
				</text>
				<text x="186" y="9">
					0:08
				</text>
				<text x="276" y="9">
					0:12
				</text>
			</g>
			<g className="stroke-border" strokeWidth="1">
				<line x1="0" y1="14" x2="360" y2="14" />
				<line x1="90" y1="10" x2="90" y2="14" />
				<line x1="180" y1="10" x2="180" y2="14" />
				<line x1="270" y1="10" x2="270" y2="14" />
			</g>

			{/* Video track */}
			<rect
				x="4"
				y="19"
				width="108"
				height="16"
				rx="3"
				className="fill-media-video/20 stroke-media-video/55"
			/>
			<text
				x="10"
				y="30"
				fontSize="8.5"
				className="fill-media-video font-medium"
			>
				Scene 1 · Intro
			</text>
			<rect
				x="116"
				y="19"
				width="124"
				height="16"
				rx="3"
				className="fill-media-video/20 stroke-media-video/55"
			/>
			<text
				x="122"
				y="30"
				fontSize="8.5"
				className="fill-media-video font-medium"
			>
				Scene 2 · Chase
			</text>
			<rect
				x="244"
				y="19"
				width="112"
				height="16"
				rx="3"
				className="fill-media-image/20 stroke-media-image/55"
			/>
			<text
				x="250"
				y="30"
				fontSize="8.5"
				className="fill-media-image font-medium"
			>
				Scene 3 · Title
			</text>

			{/* Speech + SFX track */}
			<rect
				x="12"
				y="39"
				width="116"
				height="15"
				rx="3"
				className="fill-media-speech/20 stroke-media-speech/55"
			/>
			<text
				x="18"
				y="49.5"
				fontSize="8"
				className="fill-media-speech font-medium"
			>
				Voice · &ldquo;In 2049...&rdquo;
			</text>
			<rect
				x="136"
				y="39"
				width="76"
				height="15"
				rx="3"
				className="fill-media-sound/20 stroke-media-sound/55"
			/>
			<text
				x="142"
				y="49.5"
				fontSize="8"
				className="fill-media-sound font-medium"
			>
				SFX · Rain
			</text>
			<rect
				x="220"
				y="39"
				width="118"
				height="15"
				rx="3"
				className="fill-media-speech/20 stroke-media-speech/55"
			/>
			<text
				x="226"
				y="49.5"
				fontSize="8"
				className="fill-media-speech font-medium"
			>
				Voice · &ldquo;One case...&rdquo;
			</text>

			{/* Beat-synced Music track */}
			<rect
				x="4"
				y="58"
				width="352"
				height="16"
				rx="3"
				className="fill-media-music/18 stroke-media-music/50"
			/>
			<text x="10" y="69" fontSize="8" className="fill-media-music font-medium">
				Music · Synthwave score
			</text>
			<g className="stroke-media-music/50" strokeWidth="1">
				{[116, 158, 200, 244, 286, 328].map((x) => (
					<line key={x} x1={x} y1="61" x2={x} y2="71" />
				))}
			</g>

			{/* Playhead */}
			<line
				x1="162"
				y1="8"
				x2="162"
				y2="78"
				className="stroke-foreground"
				strokeWidth="1.5"
			/>
			<polygon points="158,6 166,6 162,12" className="fill-foreground" />
		</svg>
	);
}

/** Mini SVG recreation of side-by-side take versions inside an element card. */
function TakesGraphic() {
	const takes = [
		{ label: "Take 1", note: "Wide shot", active: false },
		{ label: "Take 2", note: "Rainy noir", active: true },
		{ label: "Take 3", note: "Close-up", active: false },
	];
	return (
		<svg
			viewBox="0 0 360 62"
			fill="none"
			aria-hidden="true"
			className="h-auto w-full"
		>
			{takes.map((take, index) => {
				const x = 4 + index * 119;
				return (
					<g key={take.label}>
						<rect
							x={x}
							y="4"
							width="112"
							height="54"
							rx="6"
							className={
								take.active
									? "fill-element-card stroke-foreground"
									: "fill-element-card/70 stroke-border"
							}
							strokeWidth={take.active ? 1.5 : 1}
						/>
						{/* Mini film frame */}
						<rect
							x={x + 8}
							y="12"
							width="38"
							height="38"
							rx="4"
							className={
								take.active
									? "fill-media-video/25 stroke-media-video/50"
									: "fill-muted-foreground/15"
							}
						/>
						<polygon
							points={`${x + 23},25 ${x + 23},37 ${x + 33},31`}
							className={
								take.active ? "fill-media-video" : "fill-muted-foreground/45"
							}
						/>
						<text
							x={x + 52}
							y="25"
							fontSize="9.5"
							className={
								take.active
									? "fill-foreground font-medium"
									: "fill-muted-foreground font-medium"
							}
						>
							{take.label}
						</text>
						<text
							x={x + 52}
							y="37"
							fontSize="8"
							className="fill-muted-foreground"
						>
							{take.note}
						</text>
						{take.active && (
							<>
								<rect
									x={x + 52}
									y="42"
									width="34"
									height="11"
									rx="5.5"
									className="fill-generate"
								/>
								<text
									x={x + 58}
									y="50"
									fontSize="7.5"
									className="fill-generate-foreground font-medium"
								>
									Active
								</text>
							</>
						)}
					</g>
				);
			})}
		</svg>
	);
}

/** Mini recreation of a Sloppy copilot turn rewriting a shot and routing models. */
function CopilotGraphic() {
	return (
		<div className="flex flex-col gap-2 text-label-xs">
			<div className="self-end rounded-lg bg-generate px-2.5 py-1.5 text-generate-foreground">
				Make scene 2 rainier and swap in synth music
			</div>
			<div className="flex flex-col gap-1.5 rounded-md bg-element-card p-2">
				<div className="flex items-center gap-1.5 text-foreground">
					<RobotFill size={12} className="shrink-0" />
					<span className="font-medium">Sloppy</span>
					<span className="text-muted-foreground">updated Scene 2</span>
				</div>
				<div className="flex flex-wrap items-center gap-1.5">
					<span className="inline-flex items-center gap-1 rounded-md bg-media-video/15 px-1.5 py-0.5 text-badge font-medium text-media-video">
						<Wand2 size={10} />
						Shot 2 prompt
					</span>
					<span className="inline-flex items-center gap-1 rounded-md bg-media-music/15 px-1.5 py-0.5 text-badge font-medium text-media-music">
						<Music size={10} />
						Synthwave track
					</span>
					<span className="inline-flex items-center gap-1 rounded-md bg-media-sound/15 px-1.5 py-0.5 text-badge font-medium text-media-sound">
						<Volume2 size={10} />
						Rain SFX
					</span>
				</div>
			</div>
		</div>
	);
}
