import "server-only";
import { nanoid } from "nanoid";
import { isLocalMode } from "../local-mode";
import {
	AssetBundle,
	BundleContentsSchema,
	fetchOk,
	httpError,
	type BundleContents,
	type BundleResponse,
} from "./asset-bundle";
import { putLocalObject, type ObjectBody } from "./local-storage";

type AssetManifest = BundleContents & {
	version: number;
	type: string;
	createdAt: string;
};

type BundleFileBase = {
	key: string;
	filename: string;
	contentType: string;
};

export type BundleFileData = BundleFileBase & {
	data: Buffer | ArrayBuffer | string;
};

/** Bytes that live at someone else's URL. Re-hosted, never referenced. */
type BundleFileRemote = BundleFileBase & {
	url: string;
};

export type BundleFile = BundleFileData | BundleFileRemote;

type PutOptions = {
	contentType: string;
	overwrite: boolean;
	multipart?: boolean;
};

async function putObject(
	pathname: string,
	body: ObjectBody,
	{ contentType, overwrite, multipart }: PutOptions,
): Promise<void> {
	if (isLocalMode()) {
		await putLocalObject(pathname, body, { contentType, overwrite });
		return;
	}
	const { put } = await import("@vercel/blob");
	await put(pathname, body, {
		access: "public",
		contentType,
		addRandomSuffix: false,
		allowOverwrite: overwrite,
		multipart,
	});
}

/** A remote file served with no bytes yet, as a host may briefly do right after it reports the file done. */
export class EmptyRemoteFileError extends Error {
	constructor(key: string, provider: string) {
		super(`Empty file for "${key}" from ${provider}`);
		this.name = "EmptyRemoteFileError";
	}
}

/** The stream itself, or null when it ends before its first byte. */
async function withBytes(
	body: ReadableStream<Uint8Array> | null,
): Promise<ReadableStream<Uint8Array> | null> {
	if (!body) return null;
	const [probe, stream] = body.tee();
	const reader = probe.getReader();
	const { value } = await reader.read();
	// A tee branch's cancel settles only once the other branch ends too
	void reader.cancel();
	return value?.byteLength ? stream : null;
}

/** Remote sources stream in at an unknown size, so they upload in chunks. */
async function sourceOf(
	file: BundleFile,
	provider: string,
): Promise<{ body: ObjectBody; multipart: boolean }> {
	if ("data" in file) return { body: file.data, multipart: false };
	const response = await fetchOk(file.url, file.key);
	// Vercel rejects empty uploads as "Invalid body"
	const body = await withBytes(response.body);
	if (!body) throw new EmptyRemoteFileError(file.key, provider);
	return { body, multipart: true };
}

// Supabase Storage answers 400 for a missing object
const missingStatus = () => (isLocalMode() ? 400 : 404);

export const BundleStore = {
	async load(
		type: string,
		provider: string,
		id: string,
	): Promise<BundleResponse | null> {
		const url = AssetBundle.buildUrl(type, provider, id);
		const response = await fetch(`${url}/manifest.json`);
		if (response.status === missingStatus()) return null;
		if (!response.ok) throw httpError(response, "Failed to load asset bundle");
		return {
			id,
			type,
			provider,
			...BundleContentsSchema.parse(await response.json()),
		};
	},

	async upload(
		type: string,
		provider: string,
		files: BundleFile[],
		metadata?: Record<string, unknown>,
		{ id }: { id?: string } = {},
	): Promise<BundleResponse> {
		// Two callers naming the same bundle write the same bytes, so the second may overwrite.
		const named = id !== undefined;
		const bundleId = id ?? nanoid();
		const basePath = AssetBundle.pathOf(type, provider, bundleId);

		await Promise.all(
			files.map(async (file) => {
				const { body, multipart } = await sourceOf(file, provider);
				return putObject(`${basePath}/${file.filename}`, body, {
					contentType: file.contentType,
					overwrite: named,
					multipart,
				});
			}),
		);

		const result = Object.fromEntries(
			files.map((file) => [file.key, file.filename]),
		);

		const manifest: AssetManifest = {
			version: 1,
			type,
			createdAt: new Date().toISOString(),
			result,
			metadata,
		};

		await putObject(`${basePath}/manifest.json`, JSON.stringify(manifest), {
			contentType: "application/json",
			overwrite: named,
		});

		return { id: bundleId, type, provider, result, metadata };
	},
};
