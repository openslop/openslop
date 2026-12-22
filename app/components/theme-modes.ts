import { Monitor, Moon, Sun, type IconComponent } from "@/components/ui/icon";

/** The looks next-themes switches between, as the account menu and onboarding offer them. */
export const THEME_MODES: {
	value: "system" | "light" | "dark";
	label: string;
	/** The label as a sentence, where the choice stands alone. */
	title: string;
	description: string;
	Icon: IconComponent;
}[] = [
	{
		value: "system",
		label: "System",
		title: "Use system setting",
		description: "Matches your device",
		Icon: Monitor,
	},
	{
		value: "light",
		label: "Light",
		title: "Light mode",
		description: "Clean and bright",
		Icon: Sun,
	},
	{
		value: "dark",
		label: "Dark",
		title: "Dark mode",
		description: "Easy on the eyes",
		Icon: Moon,
	},
];
