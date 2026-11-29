"use client";

import { useEffect } from "react";
import { toast } from "sonner";
import { z } from "zod";
import { apiJson, UnreachableError } from "@/lib/clients/http";
import { reloadWhenSaved } from "@/lib/components/reload-when-saved";
import { untilDismissed } from "@/lib/toast-error";

export const CHECK_INTERVAL_MS = 10 * 60 * 1000;

const DeploymentResponse = z.object({ deploymentId: z.string().nullable() });

const latestDeployment = () =>
	apiJson("/api/deployment", DeploymentResponse).then(
		({ deploymentId }) => deploymentId,
		(error: unknown) => {
			if (error instanceof UnreachableError) return null;
			throw error;
		},
	);

const toastNewVersion = () =>
	toast("A new version of OpenSlop is available", {
		...untilDismissed,
		id: "new-version",
		action: {
			label: "Reload",
			onClick: (event) => {
				// Sonner closes the toast on click unless prevented; keep it if a save fails.
				event.preventDefault();
				void reloadWhenSaved();
			},
		},
	});

export function NewVersionWatcher() {
	useEffect(() => {
		const own = document.documentElement.dataset.dplId;
		if (!own) return;

		const check = async () => {
			if (document.visibilityState !== "visible") return;
			const latest = await latestDeployment();
			if (!latest || latest === own) return;
			stop();
			toastNewVersion();
		};
		const runCheck = () => void check();

		const interval = setInterval(runCheck, CHECK_INTERVAL_MS);
		document.addEventListener("visibilitychange", runCheck);
		const stop = () => {
			clearInterval(interval);
			document.removeEventListener("visibilitychange", runCheck);
		};
		return stop;
	}, []);

	return null;
}
