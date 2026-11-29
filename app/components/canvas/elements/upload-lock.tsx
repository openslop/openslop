"use client";

import { useState, type ReactNode } from "react";
import { resultIdentity } from "@/lib/connectors/asset-url";
import { Lock } from "@/components/ui/icon";
import { Button } from "@/components/ui/button";
import { SimpleTooltip } from "@/components/ui/tooltip";
import { useElementGeneration } from "./element-generation-context";

export function useUploadLock(onUnlock: () => void): ReactNode {
	const { result } = useElementGeneration();
	const [unlockedFor, setUnlockedFor] = useState<string>();
	const uploadId = result?.uploaded ? resultIdentity(result) : undefined;
	if (uploadId === undefined || uploadId === unlockedFor) return undefined;
	const unlock = () => {
		setUnlockedFor(uploadId);
		onUnlock();
	};
	return (
		<SimpleTooltip label="Unlock the prompt to regenerate over the upload">
			<Button variant="secondary" size="xs" onClick={unlock}>
				<Lock />
				Unlock
			</Button>
		</SimpleTooltip>
	);
}
