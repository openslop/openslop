import kebabCase from "lodash/kebabCase";
import { matchSorter } from "match-sorter";
import { z } from "zod";
import { CaptionSchema } from "@/lib/connectors/types";
import {
	UPLOAD_KINDS,
	UploadKindSchema,
	type UploadKind,
} from "@/lib/upload/upload-files";

export const ReadyMediaSchema = z.object({
	state: z.literal("ready").default("ready"),
	name: z.string(),
	kind: UploadKindSchema,
	url: z.string(),
	/** Missing on media added before it was recorded. */
	createdAt: z.string().optional(),
	captions: z.array(CaptionSchema).optional(),
	uploaded: z.boolean().optional(),
	costUsd: z.number().optional(),
});

const FailedMediaSchema = z.object({
	state: z.literal("failed"),
	name: z.string(),
	kind: UploadKindSchema,
	error: z.string(),
	createdAt: z.string(),
});

export const MediaItemSchema = z.union([FailedMediaSchema, ReadyMediaSchema]);

export type ReadyMedia = z.infer<typeof ReadyMediaSchema>;

export type FailedMedia = z.infer<typeof FailedMediaSchema>;

export type MediaItem = z.infer<typeof MediaItemSchema>;

export type UploadedMedia = Pick<ReadyMedia, "kind" | "url" | "captions">;

export type NewMedia =
	| Omit<z.input<typeof ReadyMediaSchema>, "createdAt">
	| Omit<FailedMedia, "createdAt">;

export const readyMedia = (media: readonly MediaItem[]): ReadyMedia[] =>
	media.filter((item) => item.state === "ready");

const stem = (fileName: string) => fileName.replace(/\.[^.]*$/, "");

function uniqueName(base: string, taken: Set<string>): string {
	let name = base;
	for (let n = 2; taken.has(name); n++) name = `${base}-${n}`;
	taken.add(name);
	return name;
}

export function toMediaItems(
	media: MediaItem[],
	added: NewMedia[],
): MediaItem[] {
	const taken = new Set(media.map((item) => item.name));
	const createdAt = new Date().toISOString();
	return added.map((item) => ({
		state: "ready",
		...item,
		name: uniqueName(kebabCase(stem(item.name)) || item.kind, taken),
		createdAt,
	}));
}

export function requireMedia(media: MediaItem[], url: string): ReadyMedia {
	const item = readyMedia(media).find((candidate) => candidate.url === url);
	if (!item) throw new Error(`${url} is not in the media library.`);
	return item;
}

/** A file to supply as `kind`: its library record, or the bare file when it is stored elsewhere. */
export function uploadedMedia(
	media: MediaItem[],
	url: string,
	kind: UploadKind,
): UploadedMedia {
	const item = readyMedia(media).find((candidate) => candidate.url === url);
	if (!item) return { kind, url };
	if (item.kind !== kind)
		throw new Error(
			`${item.name} is ${UPLOAD_KINDS[item.kind].noun}, not ${UPLOAD_KINDS[kind].noun}.`,
		);
	return item;
}

/** The media of one kind whose name matches the query, best match first; ties newest first. */
export const findMedia = <T extends MediaItem>(
	media: T[],
	kind: UploadKind,
	query: string,
): T[] =>
	matchSorter(
		media.filter((item) => item.kind === kind).toReversed(),
		query.trim(),
		{ keys: ["name"], baseSort: (a, b) => a.index - b.index },
	);
