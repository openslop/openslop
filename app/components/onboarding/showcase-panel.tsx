import Image, { type StaticImageData } from "next/image";
import type { ReactNode } from "react";
import heroDark from "@/assets/openslop-hero-dark.svg";
import heroLight from "@/assets/openslop-hero-light.svg";

/** Fades the shot into the page, whichever theme the page is in. */
const VIGNETTE =
	"radial-gradient(75% 70% at 50% 50%, transparent, var(--background) 100%)";
const FOCUS_MASK =
	"radial-gradient(48% 42% at 50% 50%, #000 30%, transparent 80%)";

const LAYER = "scale-110 object-cover";

/** Both layers draw the one SVG, so they play in step, and it loads lazily so it never holds up the step. */
function Shot({
	src,
	tone,
	className,
}: {
	src: StaticImageData;
	tone: string;
	className: string;
}) {
	return (
		<div className={`absolute inset-0 ${className}`}>
			<Image
				src={src}
				alt=""
				fill
				unoptimized
				className={`${LAYER} ${tone} opacity-30 blur-md`}
			/>
			<div className="absolute inset-0" style={{ maskImage: FOCUS_MASK }}>
				<Image
					src={src}
					alt=""
					fill
					unoptimized
					className={`${LAYER} ${tone} opacity-70 blur-[1px] dark:brightness-75`}
				/>
			</div>
		</div>
	);
}

/** The app's animated demo out of focus behind the step's answer: a blurred far layer, a sharper centre, grain. */
export function ShowcasePanel({ children }: { children?: ReactNode }) {
	return (
		<aside
			aria-hidden
			className="grain relative row-start-1 overflow-hidden bg-background lg:sticky lg:top-0 lg:h-dvh"
		>
			<Shot src={heroDark} tone="brightness-50" className="hidden dark:block" />
			<Shot src={heroLight} tone="" className="dark:hidden" />
			<div className="absolute inset-0" style={{ background: VIGNETTE }} />
			<div className="absolute inset-y-0 left-0 z-2 hidden mask-y-from-80% lg:flex">
				<div className="w-px bg-resizer" />
				<div className="w-px bg-resizer-shadow" />
			</div>
			<div className="absolute inset-0 z-2 hidden place-items-center p-6 lg:grid">
				{children}
			</div>
		</aside>
	);
}
