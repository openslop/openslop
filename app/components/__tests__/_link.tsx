import type { ComponentProps } from "react";
import type Link from "next/link";
import { useRouter } from "next/navigation";

/** Stands in for `next/link`, which ignores clicks without an app router around it. */
export default function TestLink({
	href,
	onNavigate,
	children,
	"aria-label": label,
}: ComponentProps<typeof Link>) {
	const router = useRouter();
	return (
		<a
			href={String(href)}
			aria-label={label}
			onClick={(event) => {
				onNavigate?.(event);
				if (event.defaultPrevented) return;
				event.preventDefault();
				router.push(String(href));
			}}
		>
			{children}
		</a>
	);
}
