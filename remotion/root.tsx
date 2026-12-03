import React from "react";
import { Composition } from "remotion";
import { ActiveCaptionFont } from "./components/active-caption-font";
import { VideoComposition } from "./compositions/video-composition";
import { VideoSettingsSchema } from "@/lib/project/video-settings";
import { buildRenderLayout } from "@/lib/render/scene-builder";
import { allSequences } from "@/lib/render/sequences";
import { COMPOSITION_ID, type RenderLayout } from "@/lib/render/types";

const defaultProps = buildRenderLayout([], VideoSettingsSchema.parse({}));

/** Every caption character in each casing, so a sliced face fetches each glyph it draws. */
function captionText(layout: RenderLayout): string {
	const text = allSequences(layout)
		.flatMap(({ element }) => element.captions ?? [])
		.map(({ text }) => text)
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
