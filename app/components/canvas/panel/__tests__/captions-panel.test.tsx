// @vitest-environment happy-dom

import { act } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { TooltipProvider } from "@/components/ui/tooltip";
import { CAPTION_PRESETS } from "@/lib/captions/caption-presets";
import { GenerationQueueProvider } from "@/lib/generation/generation-queue-provider";
import { EmptyProject } from "@/lib/project/__tests__/_empty-project";
import { ProjectStoreProvider } from "@/lib/project/project-store-provider";
import { createProjectStore, type ProjectStore } from "@/lib/project/store";
import { account } from "@/lib/user/__tests__/_account";
import { AccountStoreProvider } from "@/lib/user/account-store-provider";
import {
	click,
	clickButton,
	mountOnCanvas,
	noHistory,
} from "@/app/components/canvas/__tests__/_mount";
import { CaptionsPanel } from "../captions-panel";

vi.mock("@/lib/captions/load-caption-font", () => ({
	loadCaptionFont: async () => {},
}));
vi.mock("@/lib/captions/caption-fonts", async (original) => ({
	...(await original<typeof import("@/lib/captions/caption-fonts")>()),
	CAPTION_FONT_PREVIEW_STYLESHEETS: [],
}));

let store: ProjectStore;
let canvas: ReturnType<typeof mountOnCanvas>;

beforeEach(() => {
	store = createProjectStore();
	canvas = mountOnCanvas();
	canvas.render(
		<EmptyProject>
			<ProjectStoreProvider store={store}>
				<AccountStoreProvider account={account}>
					<GenerationQueueProvider initialState={{}} storage={noHistory}>
						<TooltipProvider>
							<CaptionsPanel />
						</TooltipProvider>
					</GenerationQueueProvider>
				</AccountStoreProvider>
			</ProjectStoreProvider>
		</EmptyProject>,
	);
});
afterEach(() => canvas.unmount());

const card = (title: string) =>
	Array.from(document.querySelectorAll("section")).find(
		(section) => section.querySelector("h3")?.textContent === title,
	);

describe("CaptionsPanel", () => {
	it("takes the captions off the video and puts them back", async () => {
		await click('[aria-label="Hide captions"]');
		expect(store.getState().videoSettings.captions).toBe(false);

		await click('[aria-label="Show captions"]');
		expect(store.getState().videoSettings.captions).toBe(true);
	});

	it("captions in the look of the preset picked", async () => {
		const [, preset] = Object.values(CAPTION_PRESETS);

		await act(async () =>
			card("Presets")?.querySelectorAll("button")[1]?.click(),
		);

		expect(store.getState().videoSettings.captionStyle).toEqual(preset.style);
	});

	it("captions in the font picked, keeping the rest of the look", async () => {
		const style = store.getState().videoSettings.captionStyle;

		await click('button[aria-label^="Caption font:"]');
		await clickButton("Bangers");

		expect(store.getState().videoSettings.captionStyle).toEqual({
			...style,
			font: "Bangers",
		});
	});

	it("restyles the spoken word and leaves the other words as they were", async () => {
		const { base, activeWord } = store.getState().videoSettings.captionStyle;

		await act(async () =>
			card("Active word style")
				?.querySelector<HTMLElement>('[aria-label^="Background color:"]')
				?.click(),
		);
		await click('button[aria-label="#ff4d6d"]');

		expect(store.getState().videoSettings.captionStyle).toMatchObject({
			base,
			activeWord: { ...activeWord, background: "#ff4d6d" },
		});
	});
});
