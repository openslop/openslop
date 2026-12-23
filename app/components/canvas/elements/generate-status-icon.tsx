import type { ReactNode } from "react";
import { Check, Sparkles } from "@/components/ui/icon";
import { Spinner } from "@/components/ui/spinner";
import type { GenerateStatus } from "../hooks/use-generate-scope";

type State = GenerateStatus["state"];

const ICONS: Record<State, ReactNode> = {
	empty: <Sparkles />,
	busy: <Spinner />,
	done: <Check />,
	pending: <Sparkles />,
};

export const GenerateStatusIcon = ({ state }: { state: State }) => ICONS[state];
