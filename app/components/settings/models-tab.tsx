"use client";

import { Button } from "@/components/ui/button";
import { Plus, RotateCcw } from "@/components/ui/icon";
import { SectionTitle } from "@/components/ui/section-title";
import { Separator } from "@/components/ui/separator";
import { ModelChips } from "@/app/components/models/model-chips";
import { ModelDefaultControl } from "@/app/components/models/model-default-control";
import {
	CONNECTOR_PRESENTATION,
	LISTED_CONNECTOR_TYPES,
} from "@/lib/connectors/presentation";
import {
	defaultModelFor,
	differsFromRecommended,
	modelEntry,
} from "@/lib/connectors/models";
import { HOSTED_PROVIDER } from "@/lib/connectors/provider-catalog";
import { toastError } from "@/lib/toast-error";
import { useSettings } from "@/lib/settings/use-settings";
import { useAccount } from "@/lib/user/use-account";
import { ProviderCard, HostedProviderCard } from "./provider-card";
import { SettingsList, SettingsRow, SettingsSection } from "./settings-section";

export function ModelsTab({ onAddProviders }: { onAddProviders: () => void }) {
	const models = useAccount((state) => state.models);
	const setModels = useAccount((state) => state.setModels);
	const resetModels = useAccount((state) => state.resetModels);
	const providerKeys = useAccount((state) => state.providerKeys);
	const settings = useSettings();
	const selected = settings.provider;

	const stored = providerKeys.map((row) => row.provider);
	// A link that named a provider leads here: it goes first, so what the link
	// was about is the first thing read.
	const shown =
		selected && !stored.includes(selected) ? [selected, ...stored] : stored;

	return (
		<div className="flex flex-col gap-6">
			<SectionTitle>Models</SectionTitle>

			<SettingsSection
				title="Providers"
				action={
					<Button size="sm" variant="generate" onClick={onAddProviders}>
						<Plus />
						Add providers
					</Button>
				}
			>
				<div className="flex flex-col gap-2">
					{shown.map((provider) =>
						provider === HOSTED_PROVIDER ? (
							<HostedProviderCard key={provider} />
						) : (
							<ProviderCard
								key={provider}
								provider={provider}
								selected={provider === selected}
								// A link pointing at a row that is gone has nothing to open.
								onDismissed={() => settings.open("models")}
							/>
						),
					)}
				</div>
			</SettingsSection>

			<Separator />

			<SettingsSection
				title="Account defaults"
				action={
					<Button
						size="sm"
						variant="secondary"
						onClick={() => void resetModels().catch(toastError)}
						disabled={!differsFromRecommended(models)}
					>
						<RotateCcw />
						Reset to recommended
					</Button>
				}
			>
				<SettingsList>
					{LISTED_CONNECTOR_TYPES.map((type) => {
						const { label, Icon } = CONNECTOR_PRESENTATION[type];
						const model = defaultModelFor(type, { account: models });
						return (
							<SettingsRow
								key={type}
								label={
									<>
										<span className="flex size-6 shrink-0 items-center justify-center rounded-md bg-secondary text-foreground">
											<Icon />
										</span>
										{label}
									</>
								}
							>
								<ModelChips meta={modelEntry(type, model)} />
								<ModelDefaultControl
									type={type}
									scope="account"
									chain={{ account: models }}
									label={label}
									onChange={(next) => void setModels(next).catch(toastError)}
								/>
							</SettingsRow>
						);
					})}
				</SettingsList>
			</SettingsSection>
		</div>
	);
}
