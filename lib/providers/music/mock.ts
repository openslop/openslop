import type { MusicGenerateParams } from "@/lib/connectors/types";
import { BLOB_BASE_URL } from "@/lib/blob";
import { MockProvider } from "../mock-base";
import type { MusicProvider } from "../types";

const BLOB_BASE = `${BLOB_BASE_URL}/assets/music/mock`;

const VARIANTS = [
	["mp3", 30],
	["m4a", 188],
	["wav", 60],
] as const;

export class MockMusic
	extends MockProvider<MusicGenerateParams>
	implements MusicProvider
{
	protected readonly delayMs = 2000;
	protected readonly variants = VARIANTS.map(
		([format, durationSec], index) => ({
			id: `${index + 1}`,
			result: { audio: `${BLOB_BASE}/${index + 1}/output.${format}` },
			metadata: { durationSec },
		}),
	);
}
