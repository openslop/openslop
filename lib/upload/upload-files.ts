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

/** Types read from the extension, since browsers report none or a vendor one for these files. */
const EXTENSION_TYPES: Record<string, string> = {
	woff2: "font/woff2",
	woff: "font/woff",
	ttf: "font/ttf",
	otf: "font/otf",
};

export const contentTypeOf = (file: File): string =>
	EXTENSION_TYPES[file.name.split(".").pop()?.toLowerCase() ?? ""] ?? file.type;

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
		contentTypes: Object.values(EXTENSION_TYPES),
	},
} as const satisfies Record<
	UploadKind | "font",
	{ noun: string; maxBytes: number; contentTypes: readonly string[] }
>;

export type FileKind = keyof typeof UPLOAD_KINDS;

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

const kindOf = <K extends FileKind>(file: File, kinds: readonly K[]) =>
	kinds.find((kind) =>
		UPLOAD_KINDS[kind].contentTypes.some((pattern: string) =>
			matchesContentType(contentTypeOf(file), pattern),
		),
	);

export function acceptedTypes(kinds: readonly FileKind[]): string {
	const types = kinds.flatMap((kind): string[] => [
		...UPLOAD_KINDS[kind].contentTypes,
	]);
	const extensions = Object.keys(EXTENSION_TYPES)
		.filter((ext) => types.includes(EXTENSION_TYPES[ext]))
		.map((ext) => `.${ext}`);
	return [...types, ...extensions].join(",");
}

export interface AcceptedFile<K extends FileKind = UploadKind> {
	file: File;
	kind: K;
}

export interface RejectedFile {
	name: string;
	reason: string;
}

function sortFile<K extends FileKind>(
	file: File,
	kinds: readonly K[],
): AcceptedFile<K> | RejectedFile {
	const kind = kindOf(file, kinds);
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

export function partitionFiles<K extends FileKind>(
	files: File[],
	kinds: readonly K[],
): {
	accepted: AcceptedFile<K>[];
	rejected: RejectedFile[];
} {
	const [accepted, rejected] = partition(
		files.map((file) => sortFile(file, kinds)),
		(sorted): sorted is AcceptedFile<K> => "kind" in sorted,
	);
	return { accepted, rejected };
}
