import { AnimatedImage, Img } from "remotion";

const canDecodeFrames = typeof ImageDecoder !== "undefined";

/** `ImageDecoder` has no SVG; the browser draws one sharp at the frame's own size. */
const isVector = (src: string) => /\.svg(?:[?#]|$)/i.test(src);

/** Decodes each frame so an animated image follows the playhead, falling back to `<Img>` for an SVG or where WebCodecs has no `ImageDecoder`. */
export function FrameImage({
	src,
	style,
}: {
	src: string;
	style: React.CSSProperties;
}) {
	return canDecodeFrames && !isVector(src) ? (
		<AnimatedImage src={src} fit="cover" style={style} />
	) : (
		<Img src={src} crossOrigin="anonymous" style={style} />
	);
}
