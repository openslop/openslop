"use client";

import { useState } from "react";
import { Check, ChevronDown, Upload } from "@/components/ui/icon";
import { TooltipIconButton } from "@/components/ui/icon-button";
import { SearchField } from "@/components/ui/search-field";
import { Spinner } from "@/components/ui/spinner";
import {
	Popover,
	PopoverContent,
	PopoverTrigger,
} from "@/components/ui/popover";
import { SimpleTooltip } from "@/components/ui/tooltip";
import {
	CAPTION_FONT_PREVIEW_STYLESHEETS,
	CAPTION_FONTS,
	captionFontFamily,
	captionFontLabel,
	captionFontStack,
	isUploadedFont,
	type CaptionFontChoice,
} from "@/lib/captions/caption-fonts";
import { useFontUpload } from "@/lib/captions/use-font-upload";
import { UploadedLabel } from "../elements/uploaded-badge";

/** Full-width font picker; each row is set in the font it selects. */
export function CaptionFontField({
	value,
	onChange,
}: {
	value: CaptionFontChoice;
	onChange: (value: CaptionFontChoice) => void;
}) {
	const [open, setOpen] = useState(false);
	const [query, setQuery] = useState("");
	const choose = (font: CaptionFontChoice) => {
		onChange(font);
		setOpen(false);
	};
	const upload = useFontUpload(choose);
	const uploading = upload.uploading.length > 0;

	const fonts: CaptionFontChoice[] = isUploadedFont(value)
		? [value, ...CAPTION_FONTS]
		: CAPTION_FONTS;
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
					aria-label={`Caption font: ${captionFontLabel(value)}`}
					className="flex h-8 w-full items-center justify-between gap-2 rounded-md bg-input px-3 text-body text-foreground transition-colors hover:bg-surface-hover focus-ring"
				>
					<span
						className="truncate pe-1"
						style={{ fontFamily: captionFontStack(value) }}
					>
						{captionFontLabel(value)}
					</span>
					<ChevronDown className="text-muted-foreground" />
				</PopoverTrigger>
			</SimpleTooltip>
			<PopoverContent
				align="start"
				aria-label="Caption font"
				className="w-64 min-w-(--radix-popover-trigger-width) p-1"
			>
				{CAPTION_FONT_PREVIEW_STYLESHEETS.map((href) => (
					<link key={href} rel="stylesheet" href={href} />
				))}
				<div className="flex items-center gap-1">
					<div className="min-w-0 flex-1">
						<SearchField
							autoFocus
							value={query}
							onChange={(event) => setQuery(event.target.value)}
							placeholder="Search…"
							aria-label="Search fonts"
							size="sm"
							className="border-transparent"
						/>
					</div>
					{upload.inputElement}
					<TooltipIconButton
						label={uploading ? "Uploading font…" : "Upload font"}
						unavailable={uploading}
						onClick={upload.openPicker}
					>
						{uploading ? <Spinner /> : <Upload />}
					</TooltipIconButton>
				</div>
				<ul className="mt-1 max-h-56 overflow-y-auto">
					{matches.map((font) => (
						<li key={captionFontFamily(font)}>
							<button
								type="button"
								onClick={() => choose(font)}
								aria-pressed={font === value}
								className="flex w-full items-center justify-between gap-2 rounded-md px-2 py-1.5 text-left text-body text-foreground transition-colors hover:bg-surface-hover focus-ring"
							>
								<span className="flex min-w-0 items-center gap-1.5">
									<span
										className="truncate pe-1"
										style={{ fontFamily: captionFontStack(font) }}
									>
										{captionFontLabel(font)}
									</span>
									{isUploadedFont(font) && (
										<UploadedLabel tooltip="Uploaded font" size="sm" />
									)}
								</span>
								{font === value && <Check size={14} className="text-accent" />}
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
