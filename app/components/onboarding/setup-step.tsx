import type { ComponentProps } from "react";
import { Badge } from "@/components/ui/badge";
import { AlertCircle, Key } from "@/components/ui/icon";
import { Switch } from "@/components/ui/switch";
import { modelEntry } from "@/lib/connectors/models";
import { isByokProvider } from "@/lib/connectors/provider-catalog";
import type { ModelRef } from "@/lib/connectors/types";
import { plural } from "@/lib/format";
import {
	NEED_LABELS,
	SETUP_MEDIA,
	type NeedLevel,
	type SetupMedia,
} from "@/lib/onboarding/media-needs";
import type { MediaSetup } from "@/lib/onboarding/media-setup";
import {
	byokModels,
	primaryType,
	type ByokModel,
} from "@/lib/onboarding/model-choice";
import { ModelSelect, ModelSelectTrigger } from "../models/model-select";
import { ProviderIcon } from "../models/provider-icon";
import { AnswerCard, AnswerStack } from "./answer-card";
import { MediaPill, MediaTypeIcon, mediaLabel } from "./media-icon";
import { StepFrame, type StepNav } from "./step-frame";

const NEED_BADGE: Record<NeedLevel, ComponentProps<typeof Badge>["variant"]> = {
	required: "caution",
	recommended: "success",
	optional: "subtle",
};

const describeModel = (media: SetupMedia, model: ModelRef) =>
	modelEntry(primaryType(media), model).description;

export function SetupStep({
	nav,
	setup,
	subtitle,
	onSwitch,
	onChange,
}: {
	nav: StepNav;
	setup: MediaSetup;
	subtitle: string;
	onSwitch: (media: SetupMedia, on: boolean) => void;
	onChange: (media: SetupMedia, model: ByokModel) => void;
}) {
	const { needs, choices, providers, active } = setup;
	const disabledRequired = SETUP_MEDIA.filter(
		(media) => needs[media] === "required" && !active.includes(media),
	);
	return (
		<StepFrame
			nav={nav}
			title="Here's your setup"
			subtitle={subtitle}
			panel={<ChosenModels setup={setup} />}
		>
			<ul className="flex flex-col gap-1.5">
				{SETUP_MEDIA.map((media) => {
					const level = needs[media];
					const on = active.includes(media);
					const choice = choices[media];
					return (
						<li
							key={media}
							className="flex min-h-11 flex-wrap items-center gap-1.5 rounded-md border border-border bg-element-card p-2"
						>
							<div className="flex min-w-0 items-center gap-1.5">
								<MediaPill media={media} />
								{on ? (
									<ModelSelect
										type={primaryType(media)}
										value={choice}
										models={byokModels(media)}
										tooltip={describeModel(media, choice)}
										onChange={({ provider, model }) => {
											if (isByokProvider(provider))
												onChange(media, { provider, model });
										}}
									>
										<ModelSelectTrigger
											model={choice}
											label={`${mediaLabel(media)} model`}
											className="min-w-0 max-w-full text-label-xs"
										/>
									</ModelSelect>
								) : (
									<span className="text-label-xs text-muted-foreground">
										Off
									</span>
								)}
							</div>
							<div className="ml-auto flex shrink-0 items-center gap-1.5">
								<Badge variant={NEED_BADGE[level]} size="inlineXs">
									{NEED_LABELS[level]}
								</Badge>
								<Switch
									aria-label={mediaLabel(media)}
									checked={on}
									onCheckedChange={(next) => onSwitch(media, next)}
								/>
							</div>
						</li>
					);
				})}
			</ul>
			{disabledRequired.length > 0 && (
				<p
					role="status"
					className="flex gap-2 rounded-md bg-caution-soft p-3 text-label-xs text-caution-soft-foreground"
				>
					<AlertCircle className="mt-0.5 shrink-0" />
					<span>
						You turned off{" "}
						{disabledRequired
							.map((media) => mediaLabel(media).toLowerCase())
							.join(", ")}
						. Your chosen formats need{" "}
						{disabledRequired.length === 1 ? "it" : "them"} to generate. You can
						add {disabledRequired.length === 1 ? "a model" : "models"} anytime
						in Settings.
					</span>
				</p>
			)}
			{active.length > 0 && (
				<p className="flex flex-wrap items-center gap-2 text-label text-muted-foreground">
					<Key />
					Next: connect {providers.length}{" "}
					{plural(providers.length, "provider")}
					<span className="flex items-center gap-1">
						{providers.map((provider) => (
							<ProviderIcon key={provider} provider={provider} />
						))}
					</span>
				</p>
			)}
		</StepFrame>
	);
}

function ChosenModels({ setup: { active, choices } }: { setup: MediaSetup }) {
	return (
		<AnswerStack>
			{active.map((media) => {
				const choice = choices[media];
				return (
					<AnswerCard
						key={media}
						title={choice.model}
						lead={<MediaTypeIcon media={media} />}
						trail={<ProviderIcon provider={choice.provider} />}
					>
						<span className="line-clamp-2">
							{describeModel(media, choice) ?? mediaLabel(media)}
						</span>
					</AnswerCard>
				);
			})}
		</AnswerStack>
	);
}
