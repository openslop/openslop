import type { ComponentProps } from "react";
import { GenerationIndicator } from "./generation-indicator";
import { CancelButton } from "./generation-overlays";

export function GenerationStatus({
	job,
	queuedReason,
	size,
	onCancel,
}: Pick<
	ComponentProps<typeof GenerationIndicator>,
	"job" | "queuedReason" | "size"
> & { onCancel?: () => void }) {
	return (
		<>
			<GenerationIndicator job={job} queuedReason={queuedReason} size={size} />
			{onCancel && <CancelButton onClick={onCancel} />}
		</>
	);
}
