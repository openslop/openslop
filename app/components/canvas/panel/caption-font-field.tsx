"use client";

import { useState } from "react";
import { Check, ChevronDown } from "@/components/ui/icon";
import { SearchField } from "@/components/ui/search-field";
import {
	Popover,
	PopoverContent,
	PopoverTrigger,
} from "@/components/ui/popover";
import { SimpleTooltip } from "@/components/ui/tooltip";
import {
	CAPTION_FONTS,
	captionFontLabel,
	captionFontsFor,
	captionFontStack,
	type CaptionFont,
} from "@/lib/captions/caption-fonts";
import { useProject } from "@/lib/project/use-project";
import { CaptionFontLibrary } from "../caption-fonts";

/** Full-width font picker; each row is set in the face it selects, faces for the project's script first. */
export function CaptionFontField({
	value,
	onChange,
}: {
	value: CaptionFont;
	onChange: (value: CaptionFont) => void;
}) {
	const [open, setOpen] = useState(false);
	const [query, setQuery] = useState("");
	const language = useProject((state) => state.scriptSettings.language);

	const matches = captionFontsFor(language).filter((font) =>
		captionFontLabel(font).toLowerCase().includes(query.trim().toLowerCase()),
	);

	return (
		<Popover
			open={open}
			onOpenChange={(next) => {
				setOpen(next);
				setQuery("");
			}}
		>
			<SimpleTooltip label="Font">
				<PopoverTrigger
					aria-label="Caption font"
					className="flex h-8 w-full items-center justify-between gap-2 rounded-md bg-input px-3 text-body text-foreground transition-colors hover:bg-surface-hover focus-ring"
				>
					<span style={{ fontFamily: captionFontStack(value) }}>
						{captionFontLabel(value)}
					</span>
					<ChevronDown className="h-4 w-4 text-muted-foreground" />
				</PopoverTrigger>
			</SimpleTooltip>
			<PopoverContent
				align="start"
				className="w-(--radix-popover-trigger-width) min-w-0 p-1"
			>
				<CaptionFontLibrary fonts={CAPTION_FONTS} />
				<SearchField
					autoFocus
					value={query}
					onChange={(event) => setQuery(event.target.value)}
					placeholder="Search…"
					aria-label="Search fonts"
					size="sm"
					className="border-transparent"
				/>
				<ul className="mt-1 max-h-56 overflow-y-auto">
					{matches.map((font) => (
						<li key={font}>
							<button
								type="button"
								onClick={() => {
									onChange(font);
									setOpen(false);
								}}
								aria-pressed={font === value}
								className="flex w-full items-center justify-between gap-2 rounded-md px-2 py-1.5 text-left text-body text-foreground transition-colors hover:bg-surface-hover focus-ring"
							>
								<span style={{ fontFamily: captionFontStack(font) }}>
									{captionFontLabel(font)}
								</span>
								{font === value && (
									<Check className="h-3.5 w-3.5 text-accent" />
								)}
							</button>
						</li>
					))}
					{matches.length === 0 && (
						<li className="px-2 py-1.5 text-label text-muted-foreground">
							No fonts match “{query}”
						</li>
					)}
				</ul>
			</PopoverContent>
		</Popover>
	);
}
