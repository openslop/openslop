"use client";

import { useEffect } from "react";
import { toast } from "sonner";
import { z } from "zod";
import { Button } from "@/components/ui/button";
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
			<Button variant="secondary" size="sm" onClick={() => location.reload()}>
				Reload
			</Button>
		),
	});

export function NewVersionWatcher() {
	useEffect(() => {
		const own = process.env.NEXT_DEPLOYMENT_ID;
		if (!own) return;

		const check = async () => {
			if (document.visibilityState !== "visible") return;
			const latest = await latestDeployment();
			if (latest && latest !== own) toastNewVersion();
		};
		const runCheck = () => void check();
		const interval = setInterval(runCheck, CHECK_INTERVAL_MS);
		document.addEventListener("visibilitychange", runCheck);
		return () => {
			clearInterval(interval);
			document.removeEventListener("visibilitychange", runCheck);
		};
	}, []);

	return null;
}
