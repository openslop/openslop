import React from "react";
import { Composition } from "remotion";
import { ActiveCaptionFont } from "./components/active-caption-font";
import { VideoComposition } from "./compositions/video-composition";
import { lineText } from "@/lib/captions/caption-layout";
import { VideoSettingsSchema } from "@/lib/project/video-settings";
import { layoutCaptions } from "@/lib/render/caption-rule";
import { buildRenderLayout } from "@/lib/render/scene-builder";
import { COMPOSITION_ID, type RenderLayout } from "@/lib/render/types";

const defaultProps = buildRenderLayout([], VideoSettingsSchema.parse({}));

/** Every caption character in each casing, so a sliced face fetches each glyph it draws. */
function captionText(layout: RenderLayout): string {
	const text = layoutCaptions(layout)
		.map(({ line }) => lineText(line))
		.join("");
	return text + text.toUpperCase() + text.toLowerCase();
}

/**
 * Only the renderer registers the font here: the Player imports
 * `VideoComposition` directly and the editor has already registered the face.
 */
const RenderedVideo: React.FC<RenderLayout> = (props) => (
	<>
		<ActiveCaptionFont
			font={props.captionStyle.font}
			text={captionText(props)}
		/>
		<VideoComposition {...props} />
	</>
);

export const RemotionRoot: React.FC = () => (
	<Composition
		id={COMPOSITION_ID}
		component={RenderedVideo}
		defaultProps={defaultProps}
		calculateMetadata={({ props }) => ({
			durationInFrames: props.totalFrames,
			fps: props.fps,
			width: props.width,
			height: props.height,
		})}
	/>
);
