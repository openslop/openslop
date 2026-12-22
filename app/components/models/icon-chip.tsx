import { Badge } from "@/components/ui/badge";
import type { IconComponent } from "@/components/ui/icon";
import { SimpleTooltip } from "@/components/ui/tooltip";

export function IconChip({
	icon: Icon,
	label,
	iconSize,
}: {
	icon: IconComponent;
	label: string;
	iconSize?: number;
}) {
	return (
		<SimpleTooltip label={label}>
			<Badge size="icon" className="text-foreground">
				<Icon size={iconSize} />
				<span className="sr-only">{label}</span>
			</Badge>
		</SimpleTooltip>
	);
}
