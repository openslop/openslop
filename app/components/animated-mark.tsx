import type { ReactNode } from "react";
import { LogoImage } from "./logo-image";

const MARK = {
	light: "/openslop-mark-animated-light.svg",
	dark: "/openslop-mark-animated-dark.svg",
};

/** The README lockup's own mark and loop, risen out of a blur as it folds from its O into the logo. */
export function AnimatedMark() {
	return (
		<LogoImage
			logo={MARK}
			alt="OpenSlop"
			size={84}
			className="animate-mark-rise"
		/>
	);
}

/** The mark alone on the page, held until whatever it waits for is ready. */
export function MarkStatus({ children }: { children: ReactNode }) {
	return (
		<div
			role="status"
			className="flex min-h-dvh flex-col items-center justify-center gap-4 overflow-hidden text-body text-muted-foreground"
		>
			<AnimatedMark />
			{children}
		</div>
	);
}
