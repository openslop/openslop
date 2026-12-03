// @vitest-environment happy-dom

import { act } from "react";
import { createRoot } from "react-dom/client";
import { expect, it } from "vitest";
import { ProjectStoreProvider } from "@/lib/project/project-store-provider";
import { createProjectStore } from "@/lib/project/store";
import { useCaptionStyle } from "../use-caption-style";

type SetStyle = ReturnType<typeof useCaptionStyle>[1];

it("lands a late patch on the style as it is now, keeping edits made meanwhile", () => {
	const store = createProjectStore();
	const renders: SetStyle[] = [];
	function Probe() {
		renders.push(useCaptionStyle()[1]);
		return null;
	}
	act(() =>
		createRoot(document.createElement("div")).render(
			<ProjectStoreProvider store={store}>
				<Probe />
			</ProjectStoreProvider>,
		),
	);
	const [setStyleWhenUploadStarted] = renders;

	act(() => renders.at(-1)?.({ fontSize: 72 }));
	act(() =>
		setStyleWhenUploadStarted?.({
			font: { url: "https://blob/Kalam.ttf", name: "Kalam" },
		}),
	);

	expect(store.getState().videoSettings.captionStyle).toMatchObject({
		fontSize: 72,
		font: { url: "https://blob/Kalam.ttf", name: "Kalam" },
	});
});
