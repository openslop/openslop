"use client";

import { NamedAssetImage } from "./named-asset-image";

export function CharacterPill({ name }: { name: string }) {
	return (
		<div className="inline-flex h-6 max-w-[140px] shrink-0 items-center gap-1.5 rounded-md pl-1 pr-2 text-muted-foreground transition-colors hover:bg-button-hover hover:text-foreground">
			<NamedAssetImage name={name} className="rounded-md" />
			<span className="truncate text-label-xs font-medium text-foreground">
				{name}
			</span>
		</div>
	);
}
