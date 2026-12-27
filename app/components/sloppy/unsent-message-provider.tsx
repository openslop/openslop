"use client";

import {
	useState,
	type Dispatch,
	type ReactNode,
	type SetStateAction,
} from "react";
import { createRequiredContext } from "@/lib/components/create-required-context";

type UnsentMessage = {
	text: string;
	setText: Dispatch<SetStateAction<string>>;
	attached: string[];
	setAttached: Dispatch<SetStateAction<string[]>>;
};

const [UnsentMessageContext, useUnsentMessage] =
	createRequiredContext<UnsentMessage>("UnsentMessageProvider");
export { useUnsentMessage };

/** Holds what is typed to Sloppy above its panel, which unmounts when another one opens. */
export function UnsentMessageProvider({ children }: { children: ReactNode }) {
	const [text, setText] = useState("");
	const [attached, setAttached] = useState<string[]>([]);
	return (
		<UnsentMessageContext value={{ text, setText, attached, setAttached }}>
			{children}
		</UnsentMessageContext>
	);
}
