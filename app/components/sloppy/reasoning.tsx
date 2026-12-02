"use client";

import { Lightbulb } from "@/components/ui/icon";
import { Disclosure, DisclosureText } from "@/components/ui/disclosure";

export function Reasoning({
	text,
	streaming,
	open,
}: {
	text: string;
	streaming: boolean;
	open: boolean;
}) {
	return (
		<Disclosure
			// Keyed on the auto state so reasoning that streams in open shuts itself
			// once Sloppy moves on, while a reader's own toggle still sticks.
			key={String(open)}
			defaultOpen={open}
			icon={<Lightbulb size={12} />}
			label={streaming ? "Thinking…" : "Done thinking"}
			pending={streaming}
		>
			<DisclosureText>{text}</DisclosureText>
		</Disclosure>
	);
}
