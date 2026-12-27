import { z } from "zod";
import { blobStore } from "../blob";

export const httpError = (response: Response, label: string) =>
	new Error(`${label} (${response.status} ${response.statusText})`);

export async function fetchOk(url: string, key: string): Promise<Response> {
	const response = await fetch(url);
	if (!response.ok) throw httpError(response, `Failed to fetch "${key}"`);
	return response;
}

/** The parts of a manifest a bundle is read through. */
export const BundleContentsSchema = z.object({
	result: z.record(z.string(), z.string()),
	metadata: z.record(z.string(), z.unknown()).optional(),
});

export type BundleContents = z.infer<typeof BundleContentsSchema>;

export const BundleResponseSchema = BundleContentsSchema.extend({
	id: z.string(),
	type: z.string(),
	provider: z.string(),
});

export type BundleResponse = z.infer<typeof BundleResponseSchema>;

export class AssetBundle {
	constructor(
		readonly url: string,
		readonly manifest: BundleContents,
	) {}

	get durationSec(): number {
		return Number(this.manifest.metadata?.durationSec ?? 0);
	}

	resolve(key: string): string {
		const value = this.manifest.result[key];
		if (!value) throw new Error(`No file "${key}" in asset bundle`);
		if (/^https?:\/\//.test(value)) return value;
		return `${this.url}/${value}`;
	}

	async fetchJson<T>(key: string, schema: z.ZodType<T>): Promise<T> {
		const response = await fetchOk(this.resolve(key), key);
		return schema.parse(await response.json());
	}

	static pathOf(type: string, provider: string, id: string): string {
		return `assets/${type}/${provider}/${id}`;
	}

	static buildUrl(type: string, provider: string, id: string): string {
		return `${blobStore.url}/${AssetBundle.pathOf(type, provider, id)}`;
	}

	static fromResponse(response: BundleResponse): AssetBundle {
		const { type, provider, id } = response;
		return new AssetBundle(AssetBundle.buildUrl(type, provider, id), response);
	}
}
