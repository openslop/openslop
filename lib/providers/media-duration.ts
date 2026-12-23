import type { Input } from "mediabunny";

export async function readDurationSec(input: Input): Promise<number> {
	try {
		return (
			(await input.getDurationFromMetadata()) ?? (await input.computeDuration())
		);
	} finally {
		input.dispose();
	}
}

/** Reads only as much of the media as its length needs, in any container. */
export async function mediaDurationSec(url: string): Promise<number> {
	const { ALL_FORMATS, Input, UrlSource } = await import("mediabunny");
	return readDurationSec(
		new Input({ source: new UrlSource(url), formats: ALL_FORMATS }),
	);
}
