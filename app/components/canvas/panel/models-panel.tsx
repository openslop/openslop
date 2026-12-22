"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { InfoTip } from "@/components/ui/info-tip";
import { Settings } from "@/components/ui/icon";
import { SegmentedControl } from "@/components/ui/segmented-control";
import { ModelDefaultControl } from "@/app/components/models/model-default-control";
import { MODEL_GROUPS } from "@/lib/connectors/model-groups";
import type { ConnectorModels, DefaultScope } from "@/lib/connectors/models";
import { useModelChain } from "@/lib/connectors/use-default-models";
import { useProject } from "@/lib/project/use-project";
import { useSettings } from "@/lib/settings/use-settings";
import { toastError } from "@/lib/toast-error";
import { useAccount } from "@/lib/user/use-account";
import { keysOf } from "@/lib/utils";
import { PanelCard, PanelField } from "./panel-card";

const SCOPES = {
	project: {
		label: "Project",
		info: "New elements in this project use these models. Any left unset follow your account defaults.",
	},
	account: {
		label: "Account",
		info: "Every project falls back to these models. Changing them doesn't touch models a project sets.",
	},
} as const satisfies Record<DefaultScope, { label: string; info: string }>;

const SCOPE_OPTIONS = keysOf(SCOPES).map((value) => ({
	value,
	label: SCOPES[value].label,
}));

export function ModelsPanel() {
	const [scope, setScope] = useState<DefaultScope>("project");
	const chain = useModelChain();
	const updateProjectModels = useProject((state) => state.updateModels);
	const setAccountModels = useAccount((state) => state.setModels);
	const settings = useSettings();

	const { label, info } = SCOPES[scope];
	const editing =
		scope === "project"
			? { chain, onChange: updateProjectModels }
			: {
					chain: { account: chain.account },
					onChange: (next: ConnectorModels) =>
						void setAccountModels(next).catch(toastError),
				};

	return (
		<PanelCard title="Default models" action={<InfoTip label={info} />}>
			<SegmentedControl
				value={scope}
				options={SCOPE_OPTIONS}
				onChange={setScope}
				ariaLabel="Defaults for"
				width="fill"
			/>
			{MODEL_GROUPS.map(({ key, label: groupLabel, types }) => (
				<PanelField key={key} label={groupLabel}>
					<ModelDefaultControl
						types={types}
						scope={scope}
						chain={editing.chain}
						label={`${label} ${groupLabel}`}
						onChange={editing.onChange}
					/>
				</PanelField>
			))}
			<Button
				size="sm"
				variant="panel"
				className="w-full"
				onClick={() => settings.open("models")}
			>
				<Settings />
				Manage
			</Button>
		</PanelCard>
	);
}
