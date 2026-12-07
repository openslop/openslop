import Image, { type StaticImageData } from "next/image";
import type { ReactNode } from "react";
import heroDark from "@/assets/openslop-hero-dark.svg";
import heroLight from "@/assets/openslop-hero-light.svg";

/** Dual-axis veil matching Linear's onboarding panel, fading seamlessly into either theme's background. */
const VEIL = [
	"linear-gradient(var(--background) 11.83%, color-mix(in oklab, var(--background) 52%, transparent) 42.48%, color-mix(in oklab, var(--background) 50%, transparent) 50%, color-mix(in oklab, var(--background) 51%, transparent) 66.74%, var(--background))",
	"linear-gradient(270deg, var(--background) 0%, color-mix(in oklab, var(--background) 30%, transparent) 30%, color-mix(in oklab, var(--background) 30%, transparent) 72%, var(--background) 100%)",
].join(", ");

const EDGE_BLUR_MASK =
	"radial-gradient(50% 42% at 50% 50%, transparent 20%, rgb(0 0 0 / 0.15) 45%, rgb(0 0 0 / 0.55) 70%, #000 95%)";

const SLANT =
	"perspective(1200px) rotateX(24deg) rotateY(-18deg) rotateZ(-14deg) scale(1.42)";

function Shot({ src, className }: { src: StaticImageData; className: string }) {
	return (
		<div
			className={`absolute inset-0 ${className}`}
			style={{ transform: SLANT }}
		>
			<Image src={src} alt="" fill unoptimized className="object-cover" />
		</div>
	);
}

/** The app's animated demo tilted behind a depth-of-field edge blur and dual-gradient veil, with grain. */
export function ShowcasePanel({ children }: { children?: ReactNode }) {
	return (
		<aside
			aria-hidden
			className="grain relative row-start-1 overflow-hidden bg-background lg:sticky lg:top-11 lg:h-[calc(100dvh-2.75rem)]"
		>
			<Shot src={heroDark} className="hidden dark:block" />
			<Shot src={heroLight} className="dark:hidden" />
			<div
				className="absolute inset-0 backdrop-blur-[4px]"
				style={{ maskImage: EDGE_BLUR_MASK }}
			/>
			<div className="absolute inset-0" style={{ backgroundImage: VEIL }} />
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
