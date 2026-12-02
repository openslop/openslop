import { Info } from "@/components/ui/icon";
import { ICON_SIZES } from "@/components/ui/icon-button";
import { SimpleTooltip } from "@/components/ui/tooltip";
import { cn } from "@/lib/utils";

/** The icon carries the text for screen readers too, since a tooltip only shows on hover. */
export function InfoTip({
	label,
	className,
}: {
	label: string;
	className?: string;
}) {
	return (
		<SimpleTooltip label={label} side="right">
			<span
				role="img"
				aria-label={label}
				className={cn(
					"flex shrink-0 items-center text-muted-foreground transition-colors hover:text-foreground",
					className,
				)}
			>
				<Info size={ICON_SIZES.header} />
			</span>
		</SimpleTooltip>
	);
}
