"use client";

import { useEffect } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { CloseButton } from "@/components/ui/close-button";
import { ToastCard } from "@/components/ui/toast-card";
import { onOtherDeployment } from "@/lib/clients/http";

function NewVersionToast({ toastId }: { toastId: string | number }) {
	return (
		<ToastCard>
			<div className="flex min-w-0 flex-1 flex-col">
				<span className="text-label font-medium">
					A new version of OpenSlop is available
				</span>
				<span className="text-label text-muted-foreground">
					Reload to keep things working
				</span>
			</div>
			<Button variant="generate" size="sm" onClick={() => location.reload()}>
				Reload
			</Button>
			<CloseButton onClick={() => toast.dismiss(toastId)} />
		</ToastCard>
	);
}

const toastNewVersion = () =>
	toast.custom((id) => <NewVersionToast toastId={id} />, {
		id: "new-version",
		position: "bottom-right",
		duration: Number.POSITIVE_INFINITY,
	});

export function NewVersionToaster() {
	useEffect(() => {
		const stop = onOtherDeployment(() => {
			stop();
			toastNewVersion();
		});
		return stop;
	}, []);
	return null;
}
