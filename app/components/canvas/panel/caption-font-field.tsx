"use client";

import { useState } from "react";
import { Check, ChevronDown, CloudUpload } from "@/components/ui/icon";
import { TooltipIconButton } from "@/components/ui/icon-button";
import { SearchField } from "@/components/ui/search-field";
import {
	Popover,
	PopoverContent,
	PopoverTrigger,
} from "@/components/ui/popover";
import { SimpleTooltip } from "@/components/ui/tooltip";
import {
	CAPTION_FONTS,
	captionFontFamily,
	captionFontLabel,
	captionFontStack,
	type CaptionFontChoice,
	type UploadedFont,
} from "@/lib/captions/caption-fonts";
import { useFontUpload } from "@/lib/captions/use-font-upload";

/** Full-width font picker; each row is set in the face it selects. */
export function CaptionFontField({
	value,
	onChange,
}: {
	value: CaptionFontChoice;
	onChange: (value: CaptionFontChoice) => void;
}) {
	const [open, setOpen] = useState(false);
	const [query, setQuery] = useState("");

	const fonts: CaptionFontChoice[] =
		typeof value === "string" ? CAPTION_FONTS : [value, ...CAPTION_FONTS];
	const matches = fonts.filter((font) =>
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
						<li key={captionFontFamily(font)}>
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

export function CaptionFontUpload({
	onUpload,
}: {
	onUpload: (font: UploadedFont) => void;
}) {
	const { openPicker, uploading, inputElement } = useFontUpload(onUpload);
	const busy = uploading.length > 0;

	return (
		<>
			{inputElement}
			<TooltipIconButton
				label={busy ? "Uploading font…" : "Upload font"}
				variant="quiet"
				unavailable={busy}
				onClick={openPicker}
			>
				<CloudUpload />
			</TooltipIconButton>
		</>
	);
}
