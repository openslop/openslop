import { pcmSilence, type PcmFormat, wavFromPcm } from "../wav";

const MONO_16BIT: PcmFormat = {
	audioFormat: 1,
	bitsPerSample: 16,
	sampleRate: 8000,
	channels: 1,
};

/** A mono 16-bit PCM WAV of silence. */
export const wav = (seconds: number): ArrayBuffer =>
	new Uint8Array(wavFromPcm(pcmSilence(seconds, MONO_16BIT), MONO_16BIT))
		.buffer;
