import { renderSize } from "@/lib/connectors/models";
import type { VisualModelEntry } from "@/lib/connectors/types";
import {
	DEFAULT_ASPECT_RATIO,
	type Dimensions,
	type MediaResolution,
} from "@/lib/project/aspect-ratio";

type SizeRequest = Partial<Dimensions> & { resolution?: MediaResolution };

/** The request's own size, else the model's at the default aspect ratio. */
export function requestedSize(entry: VisualModelEntry, request: SizeRequest) {
	const size = renderSize(entry, DEFAULT_ASPECT_RATIO, request.resolution);
	return {
		resolution: size.resolution,
		width: request.width ?? size.width,
		height: request.height ?? size.height,
	};
}
