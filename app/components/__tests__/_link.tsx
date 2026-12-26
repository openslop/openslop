import type { ComponentProps } from "react";
import type Link from "next/link";

/** Stands in for `next/link`, which ignores clicks without an app router around it. */
export default function TestLink({
	href,
	onNavigate,
	children,
	"aria-label": label,
}: ComponentProps<typeof Link>) {
	return (
		<a
			href={String(href)}
			aria-label={label}
			onClick={(event) => {
				event.preventDefault();
				onNavigate?.(event);
			}}
		>
			{children}
		</a>
	);
}
