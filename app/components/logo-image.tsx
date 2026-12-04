import Image from "next/image";
import type { Logo } from "@/lib/logos";
import { cn } from "@/lib/utils";

export function LogoImage({
	logo,
	alt,
	size,
	className,
}: {
	logo: Logo;
	alt: string;
	size: number;
	className?: string;
}) {
	const image = (src: string, themeClass?: string) => (
		<Image
			src={src}
			alt={alt}
			width={size}
			height={size}
			unoptimized
			className={cn("shrink-0 object-contain", themeClass, className)}
		/>
	);
	if (!logo.dark) return image(logo.light);
	return (
		<>
			{image(logo.light, "dark:hidden")}
			{image(logo.dark, "hidden dark:block")}
		</>
	);
}
