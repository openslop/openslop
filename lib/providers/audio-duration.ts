import { openAudio } from "./audio-containers";
import { readDurationSec } from "./media-duration";

export async function audioDurationSec(bytes: ArrayBuffer): Promise<number> {
	return readDurationSec(openAudio(await import("mediabunny"), bytes));
}
