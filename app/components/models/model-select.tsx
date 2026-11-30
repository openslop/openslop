"use client";

import type { ComponentProps, ReactNode } from "react";
import { Badge } from "@/components/ui/badge";
import {
	DropdownMenu,
	DropdownMenuContent,
	DropdownMenuItem,
	DropdownMenuSeparator,
	DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Link, Settings } from "@/components/ui/icon";
import { ICON_SIZES } from "@/components/ui/icon-button";
import { InfoTip } from "@/components/ui/info-tip";
import {
	InlineMenuTrigger,
	SelectMenuItem,
	SelectMenuSub,
	SelectMenuTrigger,
} from "@/components/ui/select-menu";
import {
	SimpleTooltip,
	Tooltip,
	TooltipContent,
	TooltipTrigger,
} from "@/components/ui/tooltip";
import { listModels, sameModel } from "@/lib/connectors/models";
import { PROVIDER_CATALOG } from "@/lib/connectors/provider-catalog";
import {
	PROVIDERS,
	type ConnectorType,
	type ModelEntry,
	type ModelRef,
	type Provider,
} from "@/lib/connectors/types";
import { useSettings } from "@/lib/settings/use-settings";
import { cn } from "@/lib/utils";
import { ModelChips } from "./model-chips";
import { ProviderIcon } from "./provider-icon";
import { useProviderKey, useProviderKeyLookup } from "./use-provider-keys";

/** Read aloud, the icon says nothing, so the provider is spelled out. */
export const modelLabel = ({ provider, model }: ModelRef): string =>
	`${model} (${PROVIDER_CATALOG[provider].name})`;

type ModelSelectProps = {
	type: ConnectorType;
	value: ModelRef;
	onChange: (model: ModelRef) => void;
};

export function ModelSelect({
	side = "bottom",
	align = "start",
	tooltip,
	footer,
	children,
	...menu
}: ModelSelectProps & {
	side?: "top" | "bottom";
	align?: "start" | "center" | "end";
	tooltip?: ReactNode;
	/** Rows after the models, such as a `ConfigureModelsItem`. */
	footer?: ReactNode;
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
					{footer}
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
	const models = listModels(type);
	const groups = groupByProvider(models);

	if (groups.length === 1)
		return <ModelRows models={models} value={value} onChange={onChange} />;
	return groups.map((group) => (
		<ProviderMenu
			key={group.provider}
			provider={group.provider}
			selected={group.provider === value.provider}
		>
			<ModelRows
				models={group.models}
				value={value}
				onChange={onChange}
				connectHints={false}
			/>
		</ProviderMenu>
	));
}

/** A provider's row, and the submenu of its models. A missing key is flagged here, once. */
function ProviderMenu({
	provider,
	selected,
	children,
}: {
	provider: Provider;
	selected: boolean;
	children: ReactNode;
}) {
	const missing = useProviderKey(provider) === null;
	return (
		<SelectMenuSub
			selected={selected}
			contentClassName={MENU_CLASS_NAME}
			trigger={
				<>
					<ProviderIcon
						provider={provider}
						size={14}
						className={cn(missing && "opacity-40")}
					/>
					<span
						className={cn(
							"min-w-0 truncate",
							missing && "text-muted-foreground",
						)}
					>
						{PROVIDER_CATALOG[provider].name}
					</span>
					{missing && <ConnectHint provider={provider} />}
				</>
			}
		>
			{children}
		</SelectMenuSub>
	);
}

function ModelRows({
	models,
	value,
	onChange,
	connectHints = true,
}: Pick<ModelSelectProps, "value" | "onChange"> & {
	models: ModelOption[];
	connectHints?: boolean;
}) {
	const keyFor = useProviderKeyLookup();
	const settings = useSettings();

	return models.map((entry) => {
		const { provider, model, description } = entry;
		const missing = keyFor(provider) === null;
		return (
			<SelectMenuItem
				key={`${provider}/${model}`}
				aria-label={modelLabel({ provider, model })}
				selected={sameModel({ provider, model }, value)}
				onSelect={() =>
					missing
						? settings.open("models", provider)
						: onChange({ provider, model })
				}
				className="gap-2"
			>
				<ProviderIcon
					provider={provider}
					size={14}
					className={cn(missing && "opacity-40")}
				/>
				<span
					className={cn("min-w-0 truncate", missing && "text-muted-foreground")}
				>
					{model}
				</span>
				{description && <InfoTip label={description} />}
				{missing && connectHints ? (
					<ConnectHint provider={provider} />
				) : (
					<ModelChips meta={entry} className="ml-auto" />
				)}
			</SelectMenuItem>
		);
	});
}

/** A way into the models settings from a picker that stands far from them. */
export function ConfigureModelsItem() {
	const settings = useSettings();
	return (
		<>
			<DropdownMenuSeparator />
			<DropdownMenuItem
				onSelect={() => settings.open("models")}
				className="py-1"
			>
				<Settings />
				Configure models
			</DropdownMenuItem>
		</>
	);
}

/** A status, not a button, so it never nests one inside a menu row. */
export function ConnectHint({ provider }: { provider: Provider }) {
	const label = `Add your ${PROVIDER_CATALOG[provider].name} API key to generate with this model`;
	return (
		<SimpleTooltip label={label}>
			<Badge variant="muted" size="xs" className="ml-auto">
				<Link />
				<span aria-hidden="true">Connect</span>
				<span className="sr-only">{label}</span>
			</Badge>
		</SimpleTooltip>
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
