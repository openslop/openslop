// @vitest-environment happy-dom

import { afterEach, describe, expect, it } from "vitest";
import { asset } from "@/lib/canvas/__tests__/_assets";
import { TooltipProvider } from "@/components/ui/tooltip";
import { mountOnCanvas } from "@/app/components/canvas/__tests__/_mount";
import { DraftSettings } from "../draft-attributes";

let canvas: ReturnType<typeof mountOnCanvas>;
afterEach(() => canvas.unmount());

describe("DraftSettings", () => {
	it("leaves continuity to the scenes", () => {
		const draft = asset("asset_media_video");
		canvas = mountOnCanvas([draft]);
		canvas.render(
			<TooltipProvider>
				<DraftSettings element={draft} />
			</TooltipProvider>,
		);
		expect(document.querySelector('[aria-label="Duration"]')).not.toBeNull();
		expect(document.querySelector('[aria-label="Continuity"]')).toBeNull();
	});
});
