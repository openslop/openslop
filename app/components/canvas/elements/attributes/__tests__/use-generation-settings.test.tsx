// @vitest-environment happy-dom

import { afterEach, describe, expect, it } from "vitest";
import type { Descendant } from "slate";
import { asset, element } from "@/lib/canvas/__tests__/_assets";
import { scene } from "@/lib/canvas/__tests__/_fixtures";
import type { GeneratableElement } from "@/lib/canvas/types";
import { CONTINUITY_ATTR } from "@/lib/connectors/video/start-frame";
import { mountOnCanvas } from "@/app/components/canvas/__tests__/_mount";
import { useGenerationSettings } from "../use-generation-settings";

function Offered({ element }: { element: GeneratableElement }) {
	return useGenerationSettings(element)
		.map(({ key }) => key)
		.join(",");
}

let canvas: ReturnType<typeof mountOnCanvas>;
afterEach(() => canvas.unmount());

function offersContinuity(target: GeneratableElement, nodes: Descendant[]) {
	canvas = mountOnCanvas(nodes);
	canvas.render(<Offered element={target} />);
	return document.body.textContent?.split(",").includes(CONTINUITY_ATTR);
}

describe("useGenerationSettings", () => {
	const video = element("el", "video");

	it("offers continuity once a visual comes before the video", () => {
		expect(
			offersContinuity(video, [scene([element("pic", "image"), video])]),
		).toBe(true);
	});

	it("leaves it out on the first video", () => {
		expect(offersContinuity(video, [scene([video])])).toBe(false);
	});

	it("leaves it out on a media draft, outside the scenes", () => {
		const draft = asset("asset_media_video");
		expect(
			offersContinuity(draft, [draft, scene([element("pic", "image")])]),
		).toBe(false);
	});
});
