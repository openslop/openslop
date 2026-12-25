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
	/** As `file-type` reports them from the file's bytes. */
	contentTypes: readonly string[];
	/** What the file picker offers. */
	extensions: readonly string[];
	/** Why a file of this type still can't be used, read from its contents. */
	problem?: (file: File) => Promise<string | undefined>;
};

/** Chrome plays HEVC only with a hardware decoder, which Linux often lacks. */
async function videoProblem(file: File): Promise<string | undefined> {
	const { ALL_FORMATS, BlobSource, Input } = await import("mediabunny");
	const input = new Input({
		source: new BlobSource(file),
		formats: ALL_FORMATS,
	});
	try {
		const hevcTracks = await input.getVideoTracks({
			filter: async (track) => (await track.getCodec()) === "hevc",
		});
		if (hevcTracks.length > 0)
			return "uses HEVC. Export it as H.264 (MP4) and upload again.";
	} catch {
		return "can't be read. It may be damaged.";
	} finally {
		input.dispose();
	}
}

export type FileKind = UploadKind | "font";

/** Popular formats only. Images are limited to what the export's `ImageDecoder` can decode. */
export const UPLOAD_KINDS: Record<FileKind, UploadKindSpec> = {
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
		extensions: [".jpg", ".jpeg", ".png", ".gif", ".webp", ".avif"],
	},
	video: {
		noun: "a video",
		maxBytes: 500 * 1024 * 1024,
		contentTypes: ["video/mp4", "video/quicktime", "video/webm"],
		extensions: [".mp4", ".mov", ".webm"],
		problem: videoProblem,
	},
	audio: {
		noun: "audio",
		maxBytes: 20 * 1024 * 1024,
		contentTypes: [
			"audio/mpeg",
			"audio/wav",
			"audio/x-m4a",
			"audio/mp4",
			"audio/aac",
			"audio/ogg",
			"audio/flac",
		],
		extensions: [".mp3", ".wav", ".m4a", ".aac", ".ogg", ".flac"],
	},
	font: {
		noun: "a font",
		maxBytes: 10 * 1024 * 1024,
		contentTypes: ["font/woff2", "font/woff", "font/ttf", "font/otf"],
		extensions: [".woff2", ".woff", ".ttf", ".otf"],
	},
};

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

const kindOf = <K extends FileKind>(type: string, kinds: readonly K[]) =>
	kinds.find((kind) => UPLOAD_KINDS[kind].contentTypes.includes(type));

export const acceptedTypes = (kinds: readonly FileKind[]) =>
	kinds.flatMap((kind) => UPLOAD_KINDS[kind].extensions).join(",");

export interface AcceptedFile<K extends FileKind = UploadKind> {
	file: File;
	kind: K;
}

export interface RejectedFile {
	name: string;
	reason: string;
}

async function classifyFile<K extends FileKind>(
	file: File,
	kinds: readonly K[],
): Promise<AcceptedFile<K> | RejectedFile> {
	const type = (await fileTypeFromBlob(file))?.mime.split(";")[0] ?? "";
	const kind = kindOf(type, kinds);
	if (!kind)
		return {
			name: file.name,
			reason: `is not ${disjunction(kinds.map((k) => UPLOAD_KINDS[k].noun))}`,
		};
	const { maxBytes, problem } = UPLOAD_KINDS[kind];
	if (file.size > maxBytes)
		return { name: file.name, reason: `is over ${maxBytes / 1024 / 1024} MB` };
	const reason = await problem?.(file);
	if (reason) return { name: file.name, reason };
	return { file: new File([file], file.name, { type }), kind };
}

export async function partitionFiles<K extends FileKind>(
	files: File[],
	kinds: readonly K[],
) {
	const [accepted, rejected] = partition(
		await Promise.all(files.map((file) => classifyFile(file, kinds))),
		(file): file is AcceptedFile<K> => "kind" in file,
	);
	return { accepted, rejected };
}
