"use client";

import type { ComponentProps, ReactNode } from "react";
import {
	DropdownMenu,
	DropdownMenuContent,
	DropdownMenuItem,
	DropdownMenuSeparator,
	DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Lightbulb, Settings } from "@/components/ui/icon";
import { ICON_SIZES } from "@/components/ui/icon-button";
import { InfoTip } from "@/components/ui/info-tip";
import {
	InlineMenuTrigger,
	SelectMenuItem,
	SelectMenuSub,
	SelectMenuTrigger,
} from "@/components/ui/select-menu";
import {
	Tooltip,
	TooltipContent,
	TooltipTrigger,
} from "@/components/ui/tooltip";
import { REASONING_LABELS } from "@/lib/connectors/llm/reasoning";
import {
	hasModel,
	listModels,
	modelEntry,
	resolveModel,
	sameModel,
} from "@/lib/connectors/models";
import { PROVIDER_CATALOG } from "@/lib/connectors/provider-catalog";
import {
	PROVIDERS,
	type ConnectorType,
	type ModelEntry,
	type ModelRef,
	type ReasoningLevel,
} from "@/lib/connectors/types";
import { useSettings } from "@/lib/settings/use-settings";
import { cn } from "@/lib/utils";
import { ModelChips } from "./model-chips";
import { ProviderIcon } from "./provider-icon";
import { useProviderKeyLookup } from "./use-provider-keys";

export const modelName = ({ model, reasoning }: ModelRef): string =>
	reasoning ? `${model} · ${REASONING_LABELS[reasoning]}` : model;

/** Read aloud, the icon says nothing, so the provider is spelled out. */
export const modelLabel = (ref: ModelRef): string =>
	`${modelName(ref)} (${PROVIDER_CATALOG[ref.provider].name})`;

type ModelSelectProps = {
	type: ConnectorType;
	value: ModelRef;
	onChange: (model: ModelRef) => void;
};

export function ModelSelect({
	side = "bottom",
	align = "start",
	tooltip,
	children,
	...menu
}: ModelSelectProps & {
	side?: "top" | "bottom";
	align?: "start" | "center" | "end";
	tooltip?: ReactNode;
	children: ReactNode;
}) {
	return (
		<Tooltip>
			<DropdownMenu modal={false}>
				<DropdownMenuTrigger asChild>
					{tooltip ? (
						<TooltipTrigger asChild>{children}</TooltipTrigger>
					) : (
						children
					)}
				</DropdownMenuTrigger>
				<DropdownMenuContent
					side={side}
					align={align}
					className={MENU_CLASS_NAME}
				>
					<ModelMenuItems {...menu} />
				</DropdownMenuContent>
			</DropdownMenu>
			{tooltip && (
				<TooltipContent side={side === "bottom" ? "top" : "bottom"}>
					{tooltip}
				</TooltipContent>
			)}
		</Tooltip>
	);
}

const MENU_CLASS_NAME = "max-h-80 min-w-72 overflow-y-auto";

type ModelOption = ModelRef & ModelEntry;

function groupByProvider(models: ModelOption[]) {
	return PROVIDERS.map((provider) => ({
		provider,
		models: models.filter((entry) => entry.provider === provider),
	})).filter((group) => group.models.length > 0);
}

/** Mounted only while the menu is open, so a closed picker subscribes to nothing. */
function ModelMenuItems({ type, value, onChange }: ModelSelectProps) {
	const keyFor = useProviderKeyLookup();
	const models = listModels(type).filter(
		({ provider }) => keyFor(provider) !== null,
	);
	const groups = groupByProvider(models);
	const rows =
		groups.length === 1 ? (
			<ModelRows
				type={type}
				models={models}
				value={value}
				onChange={onChange}
			/>
		) : (
			groups.map((group) => (
				<SelectMenuSub
					key={group.provider}
					selected={group.provider === value.provider}
					size="chip"
					contentClassName={MENU_CLASS_NAME}
					trigger={
						<>
							<ProviderIcon provider={group.provider} size={14} />
							<span className="min-w-0 truncate">
								{PROVIDER_CATALOG[group.provider].name}
							</span>
						</>
					}
				>
					<ModelRows
						type={type}
						models={group.models}
						value={value}
						onChange={onChange}
					/>
				</SelectMenuSub>
			))
		);

	const levels = reasoningLevelsOf(type, value);

	return (
		<>
			{rows}
			{models.length > 0 && <DropdownMenuSeparator />}
			{levels && value.reasoning && (
				<EffortMenu
					levels={levels}
					value={value.reasoning}
					onChange={(reasoning) => onChange({ ...value, reasoning })}
				/>
			)}
			<ConfigureModelsItem />
		</>
	);
}

function reasoningLevelsOf(type: ConnectorType, value: ModelRef) {
	if (!hasModel(type, value)) return undefined;
	const entry = modelEntry(type, value);
	return "reasoningLevels" in entry ? entry.reasoningLevels : undefined;
}

function EffortMenu({
	levels,
	value,
	onChange,
}: {
	levels: readonly ReasoningLevel[];
	value: ReasoningLevel;
	onChange: (reasoning: ReasoningLevel) => void;
}) {
	return (
		<SelectMenuSub
			selected={false}
			size="chip"
			trigger={
				<>
					<Lightbulb />
					<span>Effort</span>
					<span className="ml-auto text-muted-foreground">
						{REASONING_LABELS[value]}
					</span>
				</>
			}
		>
			{levels.map((level) => (
				<SelectMenuItem
					key={level}
					selected={level === value}
					onSelect={() => onChange(level)}
					size="chip"
				>
					{REASONING_LABELS[level]}
				</SelectMenuItem>
			))}
		</SelectMenuSub>
	);
}

function ModelRows({
	type,
	models,
	value,
	onChange,
}: ModelSelectProps & { models: ModelOption[] }) {
	return models.map((entry) => {
		const { provider, model, description } = entry;
		return (
			<SelectMenuItem
				key={`${provider}/${model}`}
				aria-label={modelLabel({ provider, model })}
				selected={sameModel({ provider, model }, value)}
				onSelect={() =>
					onChange(
						resolveModel(type, { provider, model, reasoning: value.reasoning }),
					)
				}
				size="chip"
				className="gap-2"
			>
				<ProviderIcon provider={provider} size={14} />
				<span className="min-w-0 truncate">{model}</span>
				{description && <InfoTip label={description} />}
				<ModelChips meta={entry} className="ml-auto" />
			</SelectMenuItem>
		);
	});
}

function ConfigureModelsItem() {
	const settings = useSettings();
	return (
		<DropdownMenuItem onSelect={() => settings.open("models")} className="py-1">
			<Settings />
			Configure models
		</DropdownMenuItem>
	);
}

/** The side panel's face for a model menu: the Select look, muted while the model is only inherited. */
export function ModelPanelTrigger({
	model,
	label,
	inherited = false,
	className,
	...props
}: ComponentProps<"button"> & {
	model: ModelRef;
	label: string;
	inherited?: boolean;
}) {
	return (
		<SelectMenuTrigger
			aria-label={`${label}: ${modelLabel(model)}`}
			className={cn("min-w-0", className)}
			{...props}
		>
			<ProviderIcon
				provider={model.provider}
				size={ICON_SIZES.header}
				className={cn(inherited && "opacity-70")}
			/>
			<span
				className={cn("min-w-0 truncate", inherited && "text-muted-foreground")}
			>
				{modelName(model)}
			</span>
		</SelectMenuTrigger>
	);
}

export function ModelSelectTrigger({
	model,
	label,
	...props
}: ComponentProps<"button"> & {
	model: ModelRef;
	label: string;
}) {
	return (
		<InlineMenuTrigger aria-label={`${label}: ${modelLabel(model)}`} {...props}>
			<ProviderIcon provider={model.provider} size={12} />
			<span className="min-w-0 truncate">{modelName(model)}</span>
		</InlineMenuTrigger>
	);
}
