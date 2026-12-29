"use client";

import { useState, type ReactNode } from "react";
import { createRequiredContext } from "@/lib/components/create-required-context";

type AutoScroll = {
	enabled: boolean;
	setEnabled: (enabled: boolean) => void;
};

const [AutoScrollContext, useAutoScroll] =
	createRequiredContext<AutoScroll>("AutoScrollContext");
export { useAutoScroll };

export function AutoScrollProvider({ children }: { children: ReactNode }) {
	const [enabled, setEnabled] = useState(true);
	return (
		<AutoScrollContext value={{ enabled, setEnabled }}>
			{children}
		</AutoScrollContext>
	);
}
