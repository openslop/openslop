import { fileTypeFromBlob } from "file-type";
import partition from "lodash/partition";
import { nanoid } from "nanoid";
import { z } from "zod";
import type { ResultKind } from "@/lib/canvas/types";
import { disjunction } from "@/lib/format";

export const UploadKindSchema = z.enum([
	"image",
	"video",
	"audio",
] as const satisfies readonly ResultKind[]);

export type UploadKind = z.infer<typeof UploadKindSchema>;

type UploadKindSpec = {
	noun: string;
	maxBytes: number;
	contentTypes: readonly string[];
	/** For types the file picker can't filter by, like `font/*`. */
	extensions?: readonly string[];
};

/** What a user may upload. Images are limited to what the export's `ImageDecoder` can decode. */
export const UPLOAD_KINDS = {
	image: {
		noun: "an image",
		maxBytes: 10 * 1024 * 1024,
		contentTypes: [
			"image/jpeg",
			"image/png",
			"image/gif",
			"image/webp",
			"image/avif",
		],
	},
	video: {
		noun: "a video",
		maxBytes: 500 * 1024 * 1024,
		contentTypes: ["video/*"],
	},
	audio: {
		noun: "audio",
		maxBytes: 20 * 1024 * 1024,
		contentTypes: ["audio/*"],
	},
	font: {
		noun: "a font",
		maxBytes: 10 * 1024 * 1024,
		contentTypes: ["font/*"],
		extensions: [".woff2", ".woff", ".ttf", ".otf"],
	},
} as const satisfies Record<UploadKind | "font", UploadKindSpec>;

export type FileKind = keyof typeof UPLOAD_KINDS;

const specOf = (kind: FileKind): UploadKindSpec => UPLOAD_KINDS[kind];

export interface Upload<K extends FileKind = UploadKind> {
	kind: K;
	name: string;
	url: string;
}

const UPLOAD_DIR = "assets/upload/user";

/** The only blob paths a browser may upload to: a fresh folder per file, under our own store. */
export const UPLOAD_PATHNAME = new RegExp(
	`^${UPLOAD_DIR}/[A-Za-z0-9_-]+/[A-Za-z0-9._-]+$`,
);

function sanitizeFilename(name: string): string {
	const base = name.split(/[\\/]/).pop() ?? "";
	const cleaned = base.replace(/[^A-Za-z0-9._-]/g, "_").replace(/^\.+/, "");
	return cleaned.slice(0, 200) || "upload";
}

export const uploadPathname = (filename: string) =>
	`${UPLOAD_DIR}/${nanoid()}/${sanitizeFilename(filename)}`;

/** In local mode the browser asks for an upload token for one path, then uploads to local Supabase Storage. */
export const LocalUploadRequest = z.object({
	pathname: z.string().regex(UPLOAD_PATHNAME, "Invalid upload path"),
});

export const LocalUploadGrant = z.object({ token: z.string() });

export type LocalUploadGrant = z.infer<typeof LocalUploadGrant>;

const matchesContentType = (type: string, pattern: string) =>
	pattern.endsWith("/*")
		? type.startsWith(pattern.slice(0, -1))
		: type === pattern;

const kindOf = <K extends FileKind>(type: string, kinds: readonly K[]) =>
	kinds.find((kind) =>
		specOf(kind).contentTypes.some((pattern) =>
			matchesContentType(type, pattern),
		),
	);

/** Browsers type a file from the OS's extension table, which often lacks fonts or maps them to vendor types. */
async function typedByBytes(file: File): Promise<File> {
	const detected = await fileTypeFromBlob(file);
	return detected ? new File([file], file.name, { type: detected.mime }) : file;
}

export const acceptedTypes = (kinds: readonly FileKind[]) =>
	kinds
		.flatMap((kind) => {
			const { contentTypes, extensions = [] } = specOf(kind);
			return [...contentTypes, ...extensions];
		})
		.join(",");

export interface AcceptedFile<K extends FileKind = UploadKind> {
	file: File;
	kind: K;
}

export interface RejectedFile {
	name: string;
	reason: string;
}

async function classifyFile<K extends FileKind>(
	original: File,
	kinds: readonly K[],
): Promise<AcceptedFile<K> | RejectedFile> {
	const file = kindOf(original.type, kinds)
		? original
		: await typedByBytes(original);
	const kind = kindOf(file.type, kinds);
	if (!kind)
		return {
			name: file.name,
			reason: `is not ${disjunction(kinds.map((k) => UPLOAD_KINDS[k].noun))}`,
		};
	const { maxBytes } = UPLOAD_KINDS[kind];
	if (file.size > maxBytes)
		return { name: file.name, reason: `is over ${maxBytes / 1024 / 1024} MB` };
	return { file, kind };
}

export async function partitionFiles<K extends FileKind>(
	files: File[],
	kinds: readonly K[],
): Promise<{
	accepted: AcceptedFile<K>[];
	rejected: RejectedFile[];
}> {
	const [accepted, rejected] = partition(
		await Promise.all(files.map((file) => classifyFile(file, kinds))),
		(file): file is AcceptedFile<K> => "kind" in file,
	);
	return { accepted, rejected };
}
