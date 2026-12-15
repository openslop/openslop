"use client";

import { DotGrid } from "@/components/ui/dot-grid";
import { LightRays } from "@/components/ui/light-rays";
import ComposerHero from "./composer-hero";

export default function PrePromptView() {
	return (
		<>
			<DotGrid />
			<LightRays />
			<ComposerHero />
		</>
	);
}
