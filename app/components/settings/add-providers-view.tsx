"use client";

import { useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Link } from "@/components/ui/icon";
import { SearchField } from "@/components/ui/search-field";
import { SegmentedControl } from "@/components/ui/segmented-control";
import { Tile } from "@/components/ui/tile";
import { IconChip } from "@/app/components/models/icon-chip";
import { ProviderIcon } from "@/app/components/models/provider-icon";
import { useProviderKeyLookup } from "@/app/components/models/use-provider-keys";
import {
	CONNECTOR_PRESENTATION,
	LISTED_CONNECTOR_TYPES,
} from "@/lib/connectors/presentation";
import {
	HOSTED_PROVIDER,
	PROVIDER_CATALOG,
	type BYOKProvider,
} from "@/lib/connectors/provider-catalog";
import { modalitiesFor } from "@/lib/connectors/models";
import { searchProviders } from "@/lib/connectors/provider-search";
import type { ConnectorType } from "@/lib/connectors/types";
import { KEY_STATUS } from "./provider-card";

const ALL = "all";

export function AddProvidersView({
	onPick,
}: {
	onPick: (provider: BYOKProvider) => void;
}) {
	const [query, setQuery] = useState("");
	const [capability, setCapability] = useState<ConnectorType | typeof ALL>(ALL);
	const keyFor = useProviderKeyLookup();

	const matches = searchProviders(
		query,
		capability === ALL ? null : capability,
	);

	return (
		<div className="flex flex-col gap-3">
			<SearchField
				autoFocus
				value={query}
				onChange={(event) => setQuery(event.target.value)}
				placeholder="Search providers and models"
				aria-label="Search providers and models"
			/>

			<SegmentedControl
				ariaLabel="Filter providers by capability"
				value={capability}
				onChange={setCapability}
				options={[
					{ value: ALL, label: "All" },
					...LISTED_CONNECTOR_TYPES.map((value) => ({
						value,
						label: CONNECTOR_PRESENTATION[value].label,
					})),
				]}
				className="flex-wrap"
			/>

			{matches.length === 0 ? (
				<p className="py-8 text-center text-label text-muted-foreground">
					{query.trim()
						? `Nothing matches “${query.trim()}”.`
						: "No providers for that yet."}
				</p>
			) : (
				<ul className="flex flex-col gap-2">
					{matches.map(({ provider, models }) => {
						const meta = PROVIDER_CATALOG[provider];
						const key = keyFor(provider);
						const { Icon, label } = key
							? KEY_STATUS[key.status]
							: { Icon: Link, label: "Connect" };
						return (
							<Tile
								key={provider}
								asChild
								className="flex-row flex-wrap items-center"
							>
								<li>
									<ProviderIcon provider={provider} size={28} />
									<div className="flex min-w-0 flex-1 basis-40 flex-col gap-1">
										<p className="truncate text-label font-medium text-foreground">
											{meta.name}
										</p>
										<p className="text-label-xs text-muted-foreground">
											{meta.description}
										</p>
										<div className="flex flex-wrap items-center gap-1">
											{modalitiesFor(provider).map((type) => (
												<IconChip
													key={type}
													icon={CONNECTOR_PRESENTATION[type].Icon}
													label={CONNECTOR_PRESENTATION[type].label}
													iconSize={12}
												/>
											))}
										</div>
										{models.length > 0 && (
											<p className="text-label-xs text-muted-foreground">
												Serves {models.join(", ")}
											</p>
										)}
									</div>
									{provider === HOSTED_PROVIDER ? (
										// Everyone generates on the hosted provider, so there is no key to bring.
										<Badge variant="muted" size="lg">
											<Icon />
											{label}
										</Badge>
									) : (
										<Button
											size="sm"
											variant={key ? "secondary" : "generate"}
											onClick={() => onPick(provider)}
										>
											<Icon />
											{label}
										</Button>
									)}
								</li>
							</Tile>
						);
					})}
				</ul>
			)}
		</div>
	);
}
