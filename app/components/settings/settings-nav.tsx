"use client";

import {
	InsertElement,
	Mcp,
	SlidersHorizontal,
	type IconComponent,
} from "@/components/ui/icon";
import { SectionTitle } from "@/components/ui/section-title";
import type { SettingsTab } from "@/lib/settings/use-settings";
import { cn } from "@/lib/utils";

type NavItem = { tab: SettingsTab; label: string; icon: IconComponent };

const GROUPS: { heading: string; items: NavItem[] }[] = [
	{
		heading: "Account",
		items: [
			{ tab: "models", label: "Models", icon: InsertElement },
			{ tab: "concurrency", label: "Concurrency", icon: SlidersHorizontal },
			{ tab: "mcp", label: "MCP", icon: Mcp },
		],
	},
];

export function SettingsNav({
	active,
	onSelect,
}: {
	active: SettingsTab;
	onSelect: (tab: SettingsTab) => void;
}) {
	return (
		<nav
			aria-label="Settings"
			className="flex w-44 shrink-0 flex-col gap-3 @max-2xl/dialog:w-full @max-2xl/dialog:flex-row @max-2xl/dialog:flex-wrap @max-2xl/dialog:items-center"
		>
			{GROUPS.map((group) => (
				<div
					key={group.heading}
					className="flex flex-col gap-1 @max-2xl/dialog:flex-row @max-2xl/dialog:flex-wrap @max-2xl/dialog:items-center"
				>
					<SectionTitle className="px-2 py-1 @max-2xl/dialog:sr-only">
						{group.heading}
					</SectionTitle>
					{group.items.map(({ tab, label, icon: Icon }) => (
						<button
							key={tab}
							type="button"
							aria-current={tab === active ? "page" : undefined}
							onClick={() => onSelect(tab)}
							className={cn(
								"focus-ring flex items-center gap-2 rounded-md px-2 py-1.5 text-left text-label transition-colors",
								tab === active
									? "bg-card font-medium text-foreground"
									: "text-muted-foreground hover:bg-card/60 hover:text-foreground",
							)}
						>
							<Icon size={14} />
							{label}
						</button>
					))}
				</div>
			))}
		</nav>
	);
}
