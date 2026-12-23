import {
	BufferTarget,
	EncodedPacket,
	EncodedVideoPacketSource,
	MovOutputFormat,
	Mp4OutputFormat,
	Output,
	type VideoCodec,
	WebMOutputFormat,
} from "mediabunny";

const CODEC_STRINGS: Record<"avc" | "hevc" | "vp9" | "av1", string> = {
	avc: "avc1.42001f",
	hevc: "hvc1.1.6.L93.B0",
	vp9: "vp09.00.10.08",
	av1: "av01.0.04M.08",
};

const FORMATS = {
	mp4: () => new Mp4OutputFormat(),
	"mp4 fast start": () => new Mp4OutputFormat({ fastStart: "in-memory" }),
	mov: () => new MovOutputFormat(),
	webm: () => new WebMOutputFormat(),
};

export type VideoFormat = keyof typeof FORMATS;

/** A real container holding one key frame of `codec`; the frame's bytes are not real video. */
export async function makeVideo(
	name: string,
	codec: keyof typeof CODEC_STRINGS & VideoCodec,
	format: VideoFormat = "mp4",
): Promise<File> {
	const target = new BufferTarget();
	const output = new Output({ format: FORMATS[format](), target });
	const source = new EncodedVideoPacketSource(codec);
	output.addVideoTrack(source);
	await output.start();
	await source.add(new EncodedPacket(new Uint8Array(16), "key", 0, 1 / 30), {
		decoderConfig: {
			codec: CODEC_STRINGS[codec],
			codedWidth: 64,
			codedHeight: 64,
			description: new Uint8Array(23),
		},
	});
	await output.finalize();
	return new File([target.buffer ?? new ArrayBuffer(0)], name);
}
