"use client";

import { useState } from "react";
import { AnimatedMark } from "../animated-mark";

/** Plays once on arrival, over the first step, then gets out of the way. */
export function WelcomeIntro() {
	const [playing, setPlaying] = useState(true);
	if (!playing) return null;
	return (
		<div
			aria-hidden
			className="animate-welcome-out fixed inset-0 z-50 grid place-items-center bg-background motion-reduce:hidden"
			onAnimationEnd={(event) => {
				if (event.target === event.currentTarget) setPlaying(false);
			}}
		>
			<div className="animate-mark-dim">
				<AnimatedMark />
			</div>
		</div>
	);
}
