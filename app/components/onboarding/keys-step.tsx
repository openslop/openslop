import { Key, Lock } from "@/components/ui/icon";
import {
	PROVIDER_CATALOG,
	type BYOKProvider,
} from "@/lib/connectors/provider-catalog";
import { ProviderIcon } from "../models/provider-icon";
import { useProviderKeyLookup } from "../models/use-provider-keys";
import { KEY_STATUS, ProviderCard } from "../settings/provider-card";
import { AnswerCard, AnswerStack } from "./answer-card";
import { StepFrame, type StepNav } from "./step-frame";

export function KeysStep({
	nav,
	providers,
	storage,
}: {
	nav: StepNav;
	providers: BYOKProvider[];
	/** Where keys are kept, said before asking for one. */
	storage: string;
}) {
	const keyFor = useProviderKeyLookup();
	const connected = providers.filter(
		(provider) => keyFor(provider)?.status === "valid",
	).length;
	return (
		<StepFrame
			nav={nav}
			title="Connect providers"
			subtitle={`So OpenSlop can run your chosen models (${connected} of ${providers.length} connected).`}
			panel={
				<AnswerStack>
					{providers.map((provider) => {
						const status = keyFor(provider)?.status;
						const { Icon, label } = status
							? KEY_STATUS[status]
							: { Icon: Key, label: "Waiting for a key" };
						return (
							<AnswerCard
								key={provider}
								title={PROVIDER_CATALOG[provider].name}
								lead={<ProviderIcon provider={provider} size={24} />}
								trail={
									<Icon
										className={
											status === "valid"
												? "text-success"
												: "text-muted-foreground"
										}
									/>
								}
							>
								{label}
							</AnswerCard>
						);
					})}
				</AnswerStack>
			}
		>
			<p className="flex items-center gap-2 text-label text-muted-foreground">
				<Lock />
				{storage}
			</p>
			<div className="flex flex-col gap-2">
				{providers.map((provider) => (
					<ProviderCard key={provider} provider={provider} />
				))}
			</div>
		</StepFrame>
	);
}
