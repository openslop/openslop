import Image from "next/image";
import type { ReactNode } from "react";

const mark = (theme: "light" | "dark", className: string) => (
	<Image
		src={`/onboarding/mark-${theme}.svg`}
		alt="OpenSlop"
		width={84}
		height={84}
		unoptimized
		className={className}
	/>
);

/** The README lockup's own mark, folding once from its O into the logo, risen out of a blur. It dims at the end unless held. */
export function AnimatedMark({ hold = false }: { hold?: boolean }) {
	const animation = hold ? "animate-mark-rise" : "animate-mark-welcome";
	return (
		<>
			{mark("light", `${animation} dark:hidden`)}
			{mark("dark", `${animation} hidden dark:block`)}
		</>
	);
}

/** The mark alone on the page, held until whatever it waits for is ready. */
export function MarkStatus({ children }: { children: ReactNode }) {
	return (
		<div
			role="status"
			className="flex min-h-dvh flex-col items-center justify-center gap-4 bg-background text-body text-muted-foreground"
		>
			<AnimatedMark hold />
			{children}
		</div>
	);
}
