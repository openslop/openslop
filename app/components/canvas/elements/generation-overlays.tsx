import { X, AlertCircle, AlertCircleFilled } from "@/components/ui/icon";
import { CopyButton } from "@/components/ui/copy-button";
import { Button } from "@/components/ui/button";
import { TooltipIconButton } from "@/components/ui/icon-button";
import {
	Popover,
	PopoverClose,
	PopoverContent,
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

const FAILED = "Generation failed";

/** A failed output's mark, in the middle of its face; it opens the error, with a way to copy it. */
export function ErrorMessage({ message }: { message: string }) {
	return (
		<div className="pointer-events-none absolute inset-0 z-20 flex items-center justify-center">
			<span role="status" className="sr-only">
				{FAILED}
			</span>
			<Popover>
				<SimpleTooltip label={FAILED}>
					<PopoverTrigger asChild>
						<Button
							variant="destructive"
							size="icon-sm"
							aria-label={`${FAILED}: show error`}
							className="pointer-events-auto shadow-elevation-1"
						>
							<AlertCircleFilled />
						</Button>
					</PopoverTrigger>
				</SimpleTooltip>
				<PopoverContent
					look="destructive"
					className="flex w-72 items-start gap-1.5"
				>
					<AlertCircle size={14} className="mt-px shrink-0" />
					<p className="min-w-0 flex-1 whitespace-pre-wrap wrap-break-word text-label leading-snug">
						{message}
					</p>
					<CopyButton
						text={message}
						label="Copy error message"
						variant="inherit"
						size="sm"
					/>
					<PopoverClose asChild>
						<TooltipIconButton label="Close" variant="inherit" size="sm">
							<X />
						</TooltipIconButton>
					</PopoverClose>
				</PopoverContent>
			</Popover>
		</div>
	);
}
