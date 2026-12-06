"use client";

import { useTheme } from "next-themes";
import { RadioGroup, RadioRow } from "@/components/ui/radio-group";
import { useClientValue } from "@/lib/components/use-client-value";
import { THEME_MODES } from "../theme-modes";
import { StepFrame, type StepNav } from "./step-frame";

export function LookStep({ nav }: { nav: StepNav }) {
	const { theme, setTheme } = useTheme();
	// The stored theme is only known in the browser, so hydration picks nothing.
	const hydrated = useClientValue(() => true, false);
	return (
		<StepFrame
			nav={nav}
			title="Pick your look"
			subtitle="Change it anytime by clicking your profile icon."
		>
			<RadioGroup
				aria-label="Pick your look"
				value={(hydrated && theme) || ""}
				onValueChange={setTheme}
				className="gap-1.5"
			>
				{THEME_MODES.map(({ value, title, description, Icon }) => (
					<RadioRow key={value} value={value}>
						<span className="flex size-6 shrink-0 items-center justify-center rounded-md bg-foreground/10 text-foreground">
							<Icon />
						</span>
						<span className="flex flex-col">
							<span className="text-label font-medium text-foreground">
								{title}
							</span>
							<span className="text-label text-muted-foreground">
								{description}
							</span>
						</span>
					</RadioRow>
				))}
			</RadioGroup>
		</StepFrame>
	);
}
