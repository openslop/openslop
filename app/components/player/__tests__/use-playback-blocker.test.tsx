import { renderToStaticMarkup } from "react-dom/server";
import { expect, it, vi } from "vitest";
import { usePlaybackBlocker } from "../use-playback-blocker";

let ready: boolean;
let writingScript: boolean;
vi.mock("../render-layout-context", () => ({ useLayout: () => ({ ready }) }));
vi.mock("@/app/components/sloppy/sloppy-provider", () => ({
	useSloppy: () => ({ writingScript }),
}));

function Blocked() {
	return usePlaybackBlocker() !== null && "blocked";
}

it.each([
	{ when: "the video is ready", state: [true, false], blocked: false },
	{ when: "the video isn't ready", state: [false, false], blocked: true },
	{ when: "Sloppy writes the script", state: [true, true], blocked: true },
])("blocks playback: $blocked, when $when", ({ state, blocked }) => {
	[ready, writingScript] = state;

	expect(renderToStaticMarkup(<Blocked />) === "blocked").toBe(blocked);
});
