// @vitest-environment happy-dom

import { act } from "react";
import { createRoot } from "react-dom/client";
import { expect, it, vi } from "vitest";
import { chooseFiles, pngFile } from "@/lib/upload/__tests__/_files";
import { ProjectStoreProvider } from "../project-store-provider";
import { createProjectStore } from "../store";
import { useMediaUpload } from "../use-media-upload";

vi.mock("@/lib/upload/upload-file", () => ({
	uploadFile: async (_kind: string, file: File) => `https://blob/${file.name}`,
}));

function Upload() {
	return useMediaUpload({ kinds: ["image"] }).inputElement;
}

it("keeps an uploaded file in the project's media library as an upload", async () => {
	const store = createProjectStore();
	const container = document.body.appendChild(document.createElement("div"));
	const root = createRoot(container);
	act(() =>
		root.render(
			<ProjectStoreProvider store={store}>
				<Upload />
			</ProjectStoreProvider>,
		),
	);

	await chooseFiles(container, pngFile("cat.png"));

	expect(store.getState().media).toMatchObject([
		{ name: "cat", url: "https://blob/cat.png", uploaded: true },
	]);
	act(() => root.unmount());
});
