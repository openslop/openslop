"use client";

import { useEffect, useMemo, useRef, useState, useTransition } from "react";
import { Badge } from "@/components/ui/badge";
import { FieldError } from "@/components/ui/field-error";
import { Check, Pause, Play } from "@/components/ui/icon";
import { TooltipIconButton } from "@/components/ui/icon-button";
import { Skeleton } from "@/components/ui/skeleton";
import { Spinner } from "@/components/ui/spinner";
import {
	ModelSelect,
	ModelSelectTrigger,
} from "@/app/components/models/model-select";
import type {
	ModelRef,
	TTSConnector,
	VoiceInfo,
	VoiceSearchParams,
} from "@/lib/connectors/types";
import { useCreateConnector } from "@/lib/connectors/use-create-connector";
import { errorMessage } from "@/lib/errors";
import {
	startPlayback,
	stopFailedPlayback,
} from "@/lib/components/start-playback";
import { toastError } from "@/lib/toast-error";
import { cn } from "@/lib/utils";
import { FieldHeader, FieldLabel } from "./fields";

type VoiceSearch =
	| { status: "loading" }
	| { status: "ready"; voices: VoiceInfo[] }
	| { status: "failed"; message: string };

const DEBOUNCE_MS = 300;
const VOICE_LIMIT = 50;
const LOADING: VoiceSearch = { status: "loading" };

function useVoiceSearch(
	filters: VoiceSearchParams,
	connector: TTSConnector,
): VoiceSearch {
	const [search, setSearch] = useState<VoiceSearch>(LOADING);

	useEffect(() => {
		let cancelled = false;
		const handle = setTimeout(async () => {
			setSearch(LOADING);
			try {
				const voices = await connector.searchVoices({
					...filters,
					limit: VOICE_LIMIT,
				});
				if (!cancelled) setSearch({ status: "ready", voices });
			} catch (error) {
				if (!cancelled)
					setSearch({ status: "failed", message: errorMessage(error) });
			}
		}, DEBOUNCE_MS);

		return () => {
			cancelled = true;
			clearTimeout(handle);
		};
	}, [filters, connector]);

	return search;
}

function PreviewPlayButton({ load }: { load: () => Promise<string> }) {
	const audioRef = useRef<HTMLAudioElement>(null);
	const [playing, setPlaying] = useState(false);
	const [loading, startLoading] = useTransition();

	const toggle = () => {
		const audio = audioRef.current;
		if (!audio) return;
		if (!audio.paused) {
			audio.pause();
			return;
		}
		if (audio.src) {
			startPlayback(audio);
			return;
		}
		startLoading(async () => {
			try {
				audio.src = await load();
				startPlayback(audio);
			} catch (error) {
				toastError(error, "Couldn't load the preview");
			}
		});
	};

	return (
		<>
			<audio
				ref={audioRef}
				preload="none"
				onPlay={() => setPlaying(true)}
				onPause={() => setPlaying(false)}
				onEnded={() => setPlaying(false)}
				onError={(event) => stopFailedPlayback(event.currentTarget)}
			/>
			<TooltipIconButton
				label={playing ? "Pause" : "Play"}
				onClick={toggle}
				unavailable={loading}
			>
				{loading ? (
					<Spinner className="text-muted-foreground" />
				) : playing ? (
					<Pause />
				) : (
					<Play />
				)}
			</TooltipIconButton>
		</>
	);
}

const SKELETON_ROWS = 5;

export function VoiceRow({
	voice,
	selected,
	onSelect,
	loadPreview,
}: {
	voice: VoiceInfo;
	selected: boolean;
	onSelect: () => void;
	loadPreview: () => Promise<string>;
}) {
	return (
		<div
			role="group"
			aria-label={voice.name}
			className={cn(
				"flex min-w-0 items-center gap-2 rounded-md pr-2 transition-colors",
				selected ? "bg-muted" : "hover:bg-voice-hover",
			)}
		>
			<button
				type="button"
				aria-pressed={selected}
				onClick={onSelect}
				className="flex min-w-0 flex-1 flex-col gap-1 rounded-md py-1 pl-2 text-left focus-ring"
			>
				<span className="flex min-w-0 items-center gap-1.5">
					<span className="min-w-0 flex-1 truncate text-label text-foreground">
						{voice.name}
					</span>
					{[voice.language, voice.gender].filter(Boolean).map((tag) => (
						<Badge key={tag} variant="muted" size="sm" className="uppercase">
							{tag}
						</Badge>
					))}
					{selected && <Check size={12} className="text-accent" />}
				</span>
				{voice.description && (
					<span className="truncate text-label text-muted-foreground">
						{voice.description}
					</span>
				)}
			</button>
			{voice.previewUrl && <PreviewPlayButton load={loadPreview} />}
		</div>
	);
}

export function VoicePicker({
	filters,
	model,
	selectedVoiceId,
	onSelect,
	onModelChange,
}: {
	filters: VoiceSearchParams;
	model: ModelRef;
	selectedVoiceId?: string;
	onSelect: (voice: VoiceInfo) => void;
	onModelChange: (model: ModelRef) => void;
}) {
	const { provider, model: modelName } = model;
	const createConnector = useCreateConnector();
	const connector = useMemo(
		() => createConnector("speech", { provider, model: modelName }),
		[createConnector, provider, modelName],
	);
	const search = useVoiceSearch(filters, connector);

	return (
		<div className="flex min-w-0 flex-col gap-1.5">
			<FieldHeader
				aside={
					<ModelSelect type="speech" value={model} onChange={onModelChange}>
						<ModelSelectTrigger model={model} label="Voice model" />
					</ModelSelect>
				}
			>
				<FieldLabel>Voices</FieldLabel>
			</FieldHeader>
			{search.status === "failed" && <FieldError>{search.message}</FieldError>}
			<div className="flex max-h-64 min-w-0 flex-col gap-0.5 overflow-y-auto">
				{search.status === "loading" &&
					Array.from({ length: SKELETON_ROWS }).map((_, i) => (
						<Skeleton key={`skel-${i}`} className="h-12 shrink-0 rounded-md" />
					))}
				{search.status === "ready" && search.voices.length === 0 && (
					<span className="px-2 py-3 text-center text-label-xs text-muted-foreground">
						No voices match these filters.
					</span>
				)}
				{search.status === "ready" &&
					search.voices.map((voice) => (
						<VoiceRow
							key={voice.id}
							voice={voice}
							selected={voice.id === selectedVoiceId}
							onSelect={() => onSelect(voice)}
							loadPreview={async () =>
								(await connector.voicePreview(voice.id)).url
							}
						/>
					))}
			</div>
		</div>
	);
}
