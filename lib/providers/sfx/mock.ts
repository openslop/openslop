import type { SFXGenerateParams } from "@/lib/connectors/types";
import { BLOB_BASE_URL } from "@/lib/blob";
import { MockProvider } from "../mock-base";
import type { SFXProvider } from "../types";

const BLOB_BASE = `${BLOB_BASE_URL}/assets/sfx/mock`;

const VARIANTS = [
	["mp3", 22],
	["wav", 19],
	["m4a", 2],
] as const;

export class MockSFX
	extends MockProvider<SFXGenerateParams>
	implements SFXProvider
{
	protected readonly variants = VARIANTS.map(
		([format, durationSec], index) => ({
			id: `${index + 1}`,
			result: { audio: `${BLOB_BASE}/${index + 1}/output.${format}` },
			metadata: { durationSec },
		}),
	);
}
