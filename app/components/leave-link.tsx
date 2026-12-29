"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type ComponentProps } from "react";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { useGenerationQueue } from "@/lib/generation/generation-queue-provider";

type LeaveLinkProps = Omit<
	ComponentProps<typeof Link>,
	"href" | "onNavigate"
> & { href: string };

/** A link out of the editor. It asks first while media generates, since leaving drops all but started videos. */
export function LeaveLink({ href, ...props }: LeaveLinkProps) {
	const queue = useGenerationQueue();
	const router = useRouter();
	const [asking, setAsking] = useState(false);

	return (
		<>
			<Link
				{...props}
				href={href}
				onNavigate={(event) => {
					if (!queue.isBusy()) return;
					event.preventDefault();
					setAsking(true);
				}}
			/>
			<ConfirmDialog
				target={asking ? href : undefined}
				onClose={() => setAsking(false)}
				title={() => "Leave while generating?"}
				description="Videos that have started will finish and show up when you come back. Anything else still generating won't be added, though you may still be charged for it."
				actionLabel="Leave"
				onConfirm={(to) => router.push(to)}
			/>
		</>
	);
}
