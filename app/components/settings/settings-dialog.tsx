"use client";

import { useState, type ReactNode } from "react";
import {
	DialogClose,
	DialogContent,
	DialogDescription,
	DialogTitle,
	MountedDialog,
} from "@/components/ui/dialog";
import { CloseButton } from "@/components/ui/close-button";
import { IconButton } from "@/components/ui/icon-button";
import { ArrowLeft } from "@/components/ui/icon";
import { SectionTitle } from "@/components/ui/section-title";
import type { Provider } from "@/lib/connectors/types";
import {
	closeSettings,
	openSettings,
	useSettings,
	type SettingsTab,
} from "@/lib/settings/use-settings";
import { AddProvidersView } from "./add-providers-view";
import { ConcurrencyTab } from "./concurrency-tab";
import { McpTab } from "./mcp-tab";
import { ModelsTab } from "./models-tab";
import { SettingsNav } from "./settings-nav";

function ModelsPanel() {
	const [browsing, setBrowsing] = useState(false);

	if (!browsing) return <ModelsTab onAddProviders={() => setBrowsing(true)} />;

	const pick = (provider: Provider) => {
		setBrowsing(false);
		openSettings("models", provider);
	};

	return (
		<div className="flex flex-col gap-4">
			<div className="flex items-center gap-2">
				<IconButton
					ariaLabel="Back to settings"
					onClick={() => setBrowsing(false)}
				>
					<ArrowLeft />
				</IconButton>
				<SectionTitle>Add providers</SectionTitle>
			</div>
			<AddProvidersView onPick={pick} />
		</div>
	);
}

export function SettingsDialog() {
	const { tab } = useSettings();
	const active = tab ?? "models";

	const panels = {
		models: <ModelsPanel />,
		concurrency: <ConcurrencyTab />,
		mcp: <McpTab />,
	} satisfies Record<SettingsTab, ReactNode>;

	return (
		<MountedDialog
			open={tab !== null}
			onOpenChange={(open) => !open && closeSettings()}
		>
			<DialogContent
				surface="recessed"
				showCloseButton={false}
				className="h-[min(46rem,calc(100dvh-2rem))] max-w-4xl gap-3"
			>
				<div className="flex items-center justify-between gap-3">
					<DialogTitle className="text-label font-semibold">
						Settings
					</DialogTitle>
					<DialogClose asChild>
						<CloseButton />
					</DialogClose>
				</div>
				<DialogDescription className="sr-only">
					Choose the models your work runs on, the keys behind them, how many
					elements generate at once, and the agents that can work in OpenSlop.
				</DialogDescription>

				<div className="flex min-h-0 flex-1 flex-col gap-3 @min-2xl/dialog:flex-row">
					<SettingsNav active={active} onSelect={openSettings} />
					<div className="min-h-0 flex-1 overflow-y-auto rounded-xl bg-card p-4">
						{panels[active]}
					</div>
				</div>
			</DialogContent>
		</MountedDialog>
	);
}
