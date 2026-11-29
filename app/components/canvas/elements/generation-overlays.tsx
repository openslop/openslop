import { X, AlertCircle } from "@/components/ui/icon";
import { CopyButton } from "@/components/ui/copy-button";
import { TooltipIconButton } from "@/components/ui/icon-button";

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

export function ErrorMessage({ message }: { message: string }) {
	return (
		<div className="pointer-events-none absolute inset-0 z-20 flex items-center justify-center px-12 py-2">
			<div className="pointer-events-auto flex max-h-full max-w-full items-start gap-1.5 overflow-auto rounded-lg bg-destructive px-3 py-1.5 text-destructive-foreground shadow-elevation-1">
				<AlertCircle className="mt-px h-3.5 w-3.5" />
				<p className="min-w-0 whitespace-pre-wrap wrap-break-word text-label leading-snug">
					{message}
				</p>
				<CopyButton
					text={message}
					label="Copy error message"
					variant="inherit"
					size="sm"
				/>
			</div>
		</div>
	);
}
