"use client";

import { useEffect } from "react";
import { toast } from "sonner";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import { reloadWhenReady } from "@/lib/components/reload-when-ready";
import { untilDismissed } from "@/lib/toast-error";

export const CHECK_INTERVAL_MS = 10 * 60 * 1000;

const DeploymentResponse = z.object({ deploymentId: z.string().nullable() });

// A plain fetch, so Skew Protection answers from the newest deployment; a failed check retries next time.
const latestDeployment = async () => {
	const response = await fetch("/api/deployment").catch(() => null);
	if (!response?.ok) return null;
	return DeploymentResponse.parse(await response.json()).deploymentId;
};

const toastNewVersion = () =>
	toast("A new version of OpenSlop is available", {
		...untilDismissed,
		id: "new-version",
		action: (
			<Button
				variant="secondary"
				size="sm"
				onClick={() => void reloadWhenReady()}
			>
				Reload
			</Button>
		),
	});

export function NewVersionWatcher() {
	useEffect(() => {
		const own = process.env.NEXT_DEPLOYMENT_ID;
		if (!own) return;

		const watching = new AbortController();
		const check = async () => {
			if (document.visibilityState !== "visible") return;
			const latest = await latestDeployment();
			if (!latest || latest === own) return;
			watching.abort();
			toastNewVersion();
		};
		const runCheck = () => void check();
		const interval = setInterval(runCheck, CHECK_INTERVAL_MS);
		watching.signal.addEventListener("abort", () => clearInterval(interval));
		document.addEventListener("visibilitychange", runCheck, {
			signal: watching.signal,
		});
		return () => watching.abort();
	}, []);

	return null;
}
