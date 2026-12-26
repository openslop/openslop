"use client";

import type Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type ComponentProps, type ReactNode } from "react";
import { ConfirmDeleteDialog } from "@/components/ui/confirm-delete-dialog";
import { createRequiredContext } from "@/lib/components/create-required-context";
import { useGenerationQueue } from "@/lib/generation/generation-queue-provider";

type LeaveLink = (
	href: string,
) => Pick<ComponentProps<typeof Link>, "href" | "onNavigate">;

const [LeaveConfirmContext, useLeaveLink] = createRequiredContext<LeaveLink>(
	"LeaveConfirmProvider",
);
export { useLeaveLink };

/** Every link out of the editor is a `<Link {...leaveLink(href)}>`, so none drops running generations without asking. */
export function LeaveConfirmProvider({ children }: { children: ReactNode }) {
	const queue = useGenerationQueue();
	const router = useRouter();
	const [leavingTo, setLeavingTo] = useState<string>();

	const leaveLink: LeaveLink = (href) => ({
		href,
		onNavigate: (event) => {
			if (!queue.isBusy()) return;
			event.preventDefault();
			setLeavingTo(href);
		},
	});

	return (
		<LeaveConfirmContext value={leaveLink}>
			{children}
			<ConfirmDeleteDialog
				target={leavingTo}
				onClose={() => setLeavingTo(undefined)}
				title={() => "Leave while generating?"}
				description="Anything still generating won't be added to your project. You may still be charged for what has already started."
				actionLabel="Leave"
				onConfirm={(href) => router.push(href)}
			/>
		</LeaveConfirmContext>
	);
}
