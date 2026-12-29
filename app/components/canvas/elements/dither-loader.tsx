import type { GeneratableType } from "@/lib/canvas/types";
import { cn } from "@/lib/utils";
import { animateDither, stillDither } from "./dither-renderer";
import { mediaTint } from "./media-tint";

const UNDRAWN = "linear-gradient(transparent, transparent)";
const STILL_STYLE = {
	maskImage: UNDRAWN,
	WebkitMaskImage: UNDRAWN,
	maskSize: "100% 100%",
	WebkitMaskSize: "100% 100%",
};

/** A dither in `type`'s media color: moving while `generating`, a still frame otherwise. */
export function DitherLoader({
	type,
	generating,
}: {
	type: GeneratableType;
	generating: boolean;
}) {
	return (
		<div
			aria-hidden="true"
			className={cn(
				"grain dither-grain absolute inset-0 bg-muted",
				mediaTint(type),
			)}
		>
			<div
				ref={stillDither}
				className={cn(
					"absolute inset-0 bg-current",
					generating && "hidden motion-reduce:block",
				)}
				style={STILL_STYLE}
			/>
			{generating && (
				<canvas
					ref={animateDither}
					className="absolute inset-0 size-full [image-rendering:pixelated] motion-reduce:hidden"
				/>
			)}
		</div>
	);
}
