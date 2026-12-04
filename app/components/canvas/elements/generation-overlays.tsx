import { X, AlertCircle, AlertCircleFilled } from "@/components/ui/icon";
import { CopyButton } from "@/components/ui/copy-button";
import { Button } from "@/components/ui/button";
import { TooltipIconButton } from "@/components/ui/icon-button";
import {
	Popover,
	PopoverContent,
	PopoverHeader,
	PopoverTrigger,
} from "@/components/ui/popover";
import { SimpleTooltip } from "@/components/ui/tooltip";

export function CancelButton({ onClick }: { onClick: () => void }) {
	return (
		<TooltipIconButton
			label="Cancel generation"
			shape="round"
			size="sm"
			chip
			onClick={onClick}
		>
			<X />
		</TooltipIconButton>
	);
}

/** A failed output's mark, in the middle of its face; it opens the error, with a way to copy it. */
export function ErrorMessage({ message }: { message: string }) {
	return (
		<div className="pointer-events-none absolute inset-0 z-20 flex items-center justify-center">
			<span role="status" className="sr-only">
				Generation failed
			</span>
			<Popover>
				<SimpleTooltip label="Generation failed">
					<PopoverTrigger asChild>
						<Button
							variant="destructive"
							size="icon-sm"
							aria-label="Generation failed: show error"
							className="pointer-events-auto shadow-elevation-1"
						>
							<AlertCircleFilled />
						</Button>
					</PopoverTrigger>
				</SimpleTooltip>
				<PopoverContent className="w-72">
					<PopoverHeader
						title="Generation failed"
						icon={AlertCircle}
						action={
							<CopyButton
								text={message}
								label="Copy error message"
								variant="quiet"
								size="sm"
							/>
						}
					/>
					<p className="text-label whitespace-pre-wrap wrap-break-word text-muted-foreground">
						{message}
					</p>
				</PopoverContent>
			</Popover>
		</div>
	);
}
