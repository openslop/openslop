"use client";

import { useEffect, useRef, type KeyboardEvent, type ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { ArrowLeft } from "@/components/ui/icon";
import { StepBar } from "@/components/ui/step-bar";
import { cn } from "@/lib/utils";
import { ShowcasePanel } from "./showcase-panel";

/** Where a step sits in the run and the moves out of it. */
export type StepNav = {
	index: number;
	count: number;
	onBack?: () => void;
	/** Skip and Continue both move on; only Continue waits for an answer. */
	onNext: () => void;
};

/** Enter moves on from anywhere that does not take Enter itself. */
const TAKES_ENTER = "button, a, textarea, form, [role=radio], [role=switch]";

/**
 * One step of getting set up: progress, the question, its answer on the left,
 * and the showcase on the right with whatever the answer looks like.
 */
export function StepFrame({
	nav,
	title,
	subtitle,
	canContinue = true,
	wide = false,
	footer,
	panel,
	children,
}: {
	nav: StepNav;
	title: string;
	subtitle: ReactNode;
	canContinue?: boolean;
	/** Room for a grid of media. */
	wide?: boolean;
	/** In place of Skip and Continue, for a step with its own way on. */
	footer?: ReactNode;
	panel?: ReactNode;
	children: ReactNode;
}) {
	const heading = useRef<HTMLHeadingElement>(null);
	// A new step takes focus, so a screen reader reads where it landed.
	useEffect(() => heading.current?.focus(), [title]);

	const onKeyDown = (event: KeyboardEvent) => {
		if (event.key !== "Enter" || event.defaultPrevented || !canContinue) return;
		if (event.target instanceof Element && event.target.closest(TAKES_ENTER))
			return;
		event.preventDefault();
		nav.onNext();
	};

	return (
		<div className="grid min-h-dvh grid-rows-[12rem_1fr] lg:grid-cols-[minmax(0,5fr)_minmax(0,4fr)] lg:grid-rows-1">
			<main
				onKeyDown={onKeyDown}
				className="row-start-2 flex flex-col px-6 py-8 lg:row-start-1 lg:justify-center lg:px-12 lg:py-16"
			>
				<div
					className={cn(
						"mx-auto flex w-full flex-col gap-5",
						wide ? "max-w-160" : "max-w-120",
					)}
				>
					<div className="flex flex-col gap-2">
						<p aria-live="polite" className="text-label text-muted-foreground">
							Getting you set up · Step {nav.index + 1} of {nav.count}
						</p>
						<StepBar
							count={nav.count}
							current={nav.index}
							label="Getting you set up"
						/>
					</div>

					<div key={title} className="animate-fadeInUp flex flex-col gap-1">
						<h1
							ref={heading}
							tabIndex={-1}
							className="text-heading font-medium text-balance text-foreground outline-none"
						>
							{title}
						</h1>
						<p className="font-body text-body text-muted-foreground">
							{subtitle}
						</p>
					</div>

					<div
						key={`${title}-body`}
						className="animate-fadeInUp flex flex-col gap-3"
					>
						{children}
					</div>

					<div className="flex items-center justify-between gap-2">
						{nav.onBack ? (
							<Button variant="panel" size="sm" onClick={nav.onBack}>
								<ArrowLeft />
								Back
							</Button>
						) : (
							<span />
						)}
						{footer ?? (
							<div className="flex items-center gap-1">
								<Button variant="panel" size="sm" onClick={nav.onNext}>
									Skip
								</Button>
								<Button
									variant="generate"
									size="sm"
									disabled={!canContinue}
									onClick={nav.onNext}
								>
									Continue
								</Button>
							</div>
						)}
					</div>
				</div>
			</main>
			<ShowcasePanel>{panel}</ShowcasePanel>
		</div>
	);
}
