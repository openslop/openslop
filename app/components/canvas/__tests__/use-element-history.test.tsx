// @vitest-environment happy-dom

import { act } from "react";
import { afterEach, expect, it } from "vitest";
import { TooltipProvider } from "@/components/ui/tooltip";
import { content, scene } from "@/lib/canvas/__tests__/_fixtures";
import { versionWith } from "@/lib/generation/__tests__/_generations";
import { AT, storageOf } from "@/lib/generation/__tests__/_history";
import { GenerationQueueProvider } from "@/lib/generation/generation-queue-provider";
import { LiveGraphProvider } from "@/lib/generation/live-graph-provider";
import { EmptyProject } from "@/lib/project/__tests__/_empty-project";
import { ProjectStoreProvider } from "@/lib/project/project-store-provider";
import { createProjectStore } from "@/lib/project/store";
import { ElementHistoryPopover } from "../elements/element-history-popover";
import { GenerateControlsProvider } from "../elements/generate-controls-context";
import { click, mountOnCanvas } from "./_mount";

const fox = content("image", "fox", "a red fox");
const first = versionWith({ imageUrl: "https://a/first.png", durationSec: 0 });
const second = versionWith({
	imageUrl: "https://a/second.png",
	durationSec: 0,
});
const saved = {
	elementId: "fox",
	elementType: "image",
	createdAt: AT,
} as const;
const bothVersions = storageOf(async () => [
	{ ...first, ...saved },
	{ ...second, ...saved },
]);

const HISTORY = 'button[aria-label="Generation history, 2 versions"]';
const versionInUse = () =>
	document.querySelector('li[aria-current="true"]')?.textContent;

let canvas: ReturnType<typeof mountOnCanvas>;
afterEach(() => canvas.unmount());

it("marks the version in use, before and after another one is swapped in", async () => {
	canvas = mountOnCanvas([scene([fox])]);
	canvas.render(
		<EmptyProject>
			<ProjectStoreProvider store={createProjectStore()}>
				<GenerationQueueProvider
					initialState={{ fox: { state: "ready", ...first } }}
					storage={bothVersions}
				>
					<LiveGraphProvider>
						<TooltipProvider>
							<GenerateControlsProvider element={fox}>
								<ElementHistoryPopover elementId="fox" />
							</GenerateControlsProvider>
						</TooltipProvider>
					</LiveGraphProvider>
				</GenerationQueueProvider>
			</ProjectStoreProvider>
		</EmptyProject>,
	);
	await act(async () => {});

	await click(HISTORY);
	expect(versionInUse()).toContain("v1");

	await click('button[aria-label="Use this version"]');

	await click(HISTORY);
	expect(versionInUse()).toContain("v2");
});
