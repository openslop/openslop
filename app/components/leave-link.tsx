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

/** A link out of the editor. It asks first while media generates, since leaving drops it. */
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
				description="Anything still generating won't be added to your project. You may still be charged for what has already started."
				actionLabel="Leave"
				onConfirm={(to) => router.push(to)}
			/>
		</>
	);
}
