import { CONNECTOR_PRESENTATION } from "@/lib/connectors/presentation";
import type { ConnectorType } from "@/lib/connectors/types";
import { IconChip } from "./icon-chip";

export function ModalityPills({ modalities }: { modalities: ConnectorType[] }) {
	return (
		<div className="flex flex-wrap items-center gap-1">
			{modalities.map((type) => {
				const { label, Icon } = CONNECTOR_PRESENTATION[type];
				return <IconChip key={type} icon={Icon} label={label} iconSize={12} />;
			})}
		</div>
	);
}
