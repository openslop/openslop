// @vitest-environment happy-dom

import { afterEach, describe, expect, it, vi } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { TooltipProvider } from "@/components/ui/tooltip";
import { content, scene } from "@/lib/canvas/__tests__/_fixtures";
import { GenerationQueueProvider } from "@/lib/generation/generation-queue-provider";
import { LiveGraphProvider } from "@/lib/generation/live-graph-provider";
import { storageOf } from "@/lib/generation/__tests__/_history";
import { ProjectProvider } from "@/lib/project/project-provider";
import { ProjectStoreProvider } from "@/lib/project/project-store-provider";
import { createProjectStore } from "@/lib/project/store";
import { click, mountOnCanvas } from "@/app/components/canvas/__tests__/_mount";
import { RunConfirmProvider } from "@/app/components/canvas/run-confirm/run-confirm-provider";
import { ElementGenerateButton, StaleIndicator } from "../generate-button";
import { GenerateControlsProvider } from "../generate-controls-context";

vi.mock("@/lib/generation/generate-for-element", () => ({
	generateForElement: async () => ({
		imageUrl: "https://cdn.example/fox.png",
		durationSec: 0,
	}),
}));

const spokenText = (node: React.ReactNode) => {
	const container = document.createElement("div");
	container.innerHTML = renderToStaticMarkup(
		<TooltipProvider>{node}</TooltipProvider>,
	);
	container
		.querySelectorAll('[aria-hidden="true"]')
		.forEach((hidden) => hidden.remove());
	return container.textContent;
};

describe("StaleIndicator", () => {
	it("tells a screen reader why the element is stale, not only that it is", () => {
		const reason = "The prompt changed — regenerate to update";
		expect(spokenText(<StaleIndicator reason={reason} />)).toBe(
			`Stale: ${reason}`,
		);
	});
});

describe("ElementGenerateButton", () => {
	const fox = content("image", "fox", "a red fox");
	let canvas: ReturnType<typeof mountOnCanvas>;

	afterEach(() => canvas.unmount());

	it("generates its element, then offers to regenerate it", async () => {
		canvas = mountOnCanvas([scene([fox])]);
		canvas.render(
			<ProjectProvider
				projectId="project-1"
				initialScript=""
				initialTranscript={[]}
			>
				<ProjectStoreProvider store={createProjectStore()}>
					<GenerationQueueProvider initialState={{}} storage={storageOf()}>
						<LiveGraphProvider>
							<RunConfirmProvider>
								<TooltipProvider>
									<GenerateControlsProvider element={fox}>
										<ElementGenerateButton />
									</GenerateControlsProvider>
								</TooltipProvider>
							</RunConfirmProvider>
						</LiveGraphProvider>
					</GenerationQueueProvider>
				</ProjectStoreProvider>
			</ProjectProvider>,
		);

		await click('button[aria-label="Generate"]');

		expect(
			document.body.querySelector('button[aria-label="Regenerate"]'),
		).not.toBeNull();
	});
});
