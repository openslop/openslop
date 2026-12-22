import Image from "next/image";

const mark = (theme: "light" | "dark", className: string) => (
	<Image
		src={`/onboarding/mark-${theme}.svg`}
		alt="OpenSlop"
		width={84}
		height={84}
		unoptimized
		className={`animate-mark-welcome ${className}`}
	/>
);

/** The README lockup's own mark, folding once from its O into the logo, risen out of a blur. */
export function AnimatedMark() {
	return (
		<>
			{mark("light", "dark:hidden")}
			{mark("dark", "hidden dark:block")}
		</>
	);
}
