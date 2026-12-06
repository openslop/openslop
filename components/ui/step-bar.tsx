import { cn } from "@/lib/utils";

/** How far along a run of steps is: one segment per step, filled up to the current one. */
function StepBar({
	count,
	current,
	label,
	className,
}: {
	count: number;
	/** Zero-based. */
	current: number;
	label: string;
	className?: string;
}) {
	return (
		<div
			role="progressbar"
			aria-label={label}
			aria-valuemin={1}
			aria-valuemax={count}
			aria-valuenow={current + 1}
			className={cn("flex gap-1", className)}
		>
			{Array.from({ length: count }, (_, index) => (
				<span
					key={index}
					data-done={index <= current || undefined}
					className="h-0.75 flex-1 rounded-full bg-border transition-colors duration-(--duration-fast) data-done:bg-foreground"
				/>
			))}
		</div>
	);
}

export { StepBar };
