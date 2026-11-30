import { AnimatedImage, Img } from "remotion";
import { isSvgUrl } from "@/lib/connectors/image/enums";

const canDecodeFrames = typeof ImageDecoder !== "undefined";

/** Decodes each frame so an animated image follows the playhead, falling back to `<Img>` where WebCodecs has no `ImageDecoder`. */
export function FrameImage({
	src,
	style,
}: {
	src: string;
	style: React.CSSProperties;
}) {
	// ImageDecoder cannot decode SVG, so <Img> draws it, sharp at any size.
	return canDecodeFrames && !isSvgUrl(src) ? (
		<AnimatedImage src={src} fit="cover" style={style} />
	) : (
		<Img src={src} crossOrigin="anonymous" style={style} />
	);
}
