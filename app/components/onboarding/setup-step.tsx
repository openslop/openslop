import type { ComponentProps } from "react";
import { Badge } from "@/components/ui/badge";
import { Key } from "@/components/ui/icon";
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
	ownKeyModels,
	primaryType,
	type OwnKeyModel,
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
	onChange: (media: SetupMedia, model: OwnKeyModel) => void;
}) {
	const { needs, choices, providers, active } = setup;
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
							className="flex min-h-11 items-center gap-1.5 rounded-md border border-border bg-element-card p-2"
						>
							<MediaPill media={media} />
							{on ? (
								<ModelSelect
									type={primaryType(media)}
									value={choice}
									models={ownKeyModels(media)}
									tooltip={describeModel(media, choice)}
									onChange={({ provider, model }) => {
										if (isByokProvider(provider))
											onChange(media, { provider, model });
									}}
								>
									<ModelSelectTrigger
										model={choice}
										label={`${mediaLabel(media)} model`}
										className="text-label-xs"
									/>
								</ModelSelect>
							) : (
								<span className="text-label-xs text-muted-foreground">Off</span>
							)}
							<Badge
								variant={NEED_BADGE[level]}
								size="inlineXs"
								className="ml-auto"
							>
								{NEED_LABELS[level]}
							</Badge>
							<Switch
								aria-label={mediaLabel(media)}
								checked={on}
								disabled={level === "required"}
								onCheckedChange={(next) => onSwitch(media, next)}
							/>
						</li>
					);
				})}
			</ul>
			{active.length > 0 && (
				<p className="flex items-center gap-2 text-label text-muted-foreground">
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
