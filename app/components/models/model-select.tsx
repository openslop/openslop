"use client";

import type { ComponentProps, ReactNode } from "react";
import {
	DropdownMenu,
	DropdownMenuContent,
	DropdownMenuItem,
	DropdownMenuSeparator,
	DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Settings } from "@/components/ui/icon";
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
import {
	DEFAULT_REASONING,
	REASONING_LABELS,
	REASONING_LEVELS,
	reasoningMeta,
} from "@/lib/connectors/llm/reasoning";
import { listModels, sameModel, type ModelPin } from "@/lib/connectors/models";
import { PROVIDER_CATALOG } from "@/lib/connectors/provider-catalog";
import {
	PROVIDERS,
	type ConnectorType,
	type ModelEntry,
	type ModelRef,
} from "@/lib/connectors/types";
import { useSettings } from "@/lib/settings/use-settings";
import { cn } from "@/lib/utils";
import { ModelChips } from "./model-chips";
import { ProviderIcon } from "./provider-icon";
import { useProviderKeyLookup } from "./use-provider-keys";

/** Read aloud, the icon says nothing, so the provider is spelled out. */
export const modelLabel = ({ provider, model }: ModelRef): string =>
	`${model} (${PROVIDER_CATALOG[provider].name})`;

type ModelSelectProps = {
	type: ConnectorType;
	value: ModelPin;
	onChange: (model: ModelPin) => void;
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

	return (
		<>
			{rows}
			{models.length > 0 && <DropdownMenuSeparator />}
			<ConfigureModelsItem />
		</>
	);
}

type RowsProps = ModelSelectProps & { models: ModelOption[] };

function ModelRows({ type, models, ...pick }: RowsProps) {
	return models.map((entry) =>
		type === "llm" ? (
			<ReasoningSub
				key={`${entry.provider}/${entry.model}`}
				entry={entry}
				{...pick}
			/>
		) : (
			<SelectMenuItem
				key={`${entry.provider}/${entry.model}`}
				aria-label={modelLabel(entry)}
				selected={sameModel(entry, pick.value)}
				onSelect={() =>
					pick.onChange({ provider: entry.provider, model: entry.model })
				}
				size="chip"
				className="gap-2"
			>
				<ModelName entry={entry} />
				<ModelChips meta={entry} className="ml-auto" />
			</SelectMenuItem>
		),
	);
}

function ModelName({ entry }: { entry: ModelOption }) {
	return (
		<>
			<ProviderIcon provider={entry.provider} size={14} />
			<span className="min-w-0 truncate">{entry.model}</span>
			{entry.description && <InfoTip label={entry.description} />}
		</>
	);
}

/** A text model's row opens onto how hard it thinks, and each level carries its own cost and speed. */
function ReasoningSub({
	entry,
	value,
	onChange,
}: Pick<ModelSelectProps, "value" | "onChange"> & { entry: ModelOption }) {
	const { provider, model } = entry;
	const picked = sameModel(entry, value);
	return (
		<SelectMenuSub
			selected={picked}
			size="chip"
			contentClassName={MENU_CLASS_NAME}
			trigger={<ModelName entry={entry} />}
		>
			{REASONING_LEVELS.map((reasoning) => (
				<SelectMenuItem
					key={reasoning}
					aria-label={`${modelLabel(entry)}, ${REASONING_LABELS[reasoning]} reasoning`}
					selected={
						picked && (value.reasoning ?? DEFAULT_REASONING) === reasoning
					}
					onSelect={() => onChange({ provider, model, reasoning })}
					size="chip"
					className="gap-2"
				>
					<span className="min-w-0 truncate">
						{REASONING_LABELS[reasoning]}
					</span>
					<ModelChips
						meta={reasoningMeta(entry, reasoning)}
						className="ml-auto"
					/>
				</SelectMenuItem>
			))}
		</SelectMenuSub>
	);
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
				{model.model}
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
			<span className="min-w-0 truncate">{model.model}</span>
		</InlineMenuTrigger>
	);
}
