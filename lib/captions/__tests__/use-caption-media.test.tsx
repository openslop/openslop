// @vitest-environment happy-dom

import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { Slate, withReact } from "slate-react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { makeEditor } from "@/lib/canvas/__tests__/_assets";
import { storageOf } from "@/lib/generation/__tests__/_history";
import type { generateForElement } from "@/lib/generation/generate-for-element";
import { GenerationQueueProvider } from "@/lib/generation/generation-queue-provider";
import { EmptyProject } from "@/lib/project/__tests__/_empty-project";
import { ProjectStoreProvider } from "@/lib/project/project-store-provider";
import { createProjectStore, ProjectDataSchema } from "@/lib/project/store";
import { useCaptionMedia } from "../use-caption-media";
import { toCaption } from "../word-captions";

const generate = vi.hoisted(() => vi.fn<typeof generateForElement>());
vi.mock("@/lib/generation/generate-for-element", () => ({
	generateForElement: generate,
}));

const song = {
	name: "song",
	kind: "audio" as const,
	url: "https://example.com/song.mp3",
};
const heard = [toCaption("hi", 0, 1)];

const container = document.body.appendChild(document.createElement("div"));
let root: Root;
let captionMedia: ReturnType<typeof useCaptionMedia>;

function Probe({ onRead }: { onRead: (read: typeof captionMedia) => void }) {
	onRead(useCaptionMedia());
	return null;
}

function mount(language = "auto") {
	root = createRoot(container);
	act(() =>
		root.render(
			<Slate editor={withReact(makeEditor())} initialValue={[]}>
				<EmptyProject>
					<ProjectStoreProvider
						store={createProjectStore(
							ProjectDataSchema.parse({
								media: [song],
								scriptSettings: { language },
							}),
						)}
					>
						<GenerationQueueProvider initialState={{}} storage={storageOf()}>
							<Probe onRead={(read) => (captionMedia = read)} />
						</GenerationQueueProvider>
					</ProjectStoreProvider>
				</EmptyProject>
			</Slate>,
		),
	);
}

beforeEach(() => mount());

afterEach(() => act(() => root.unmount()));

it("gives back the words it heard in the file", async () => {
	generate.mockResolvedValue({ durationSec: 2, textTimestamps: heard });

	await act(() => expect(captionMedia(song)).resolves.toEqual(heard));
});

it("fails with what went wrong when the file can't be captioned", async () => {
	generate.mockRejectedValue(new Error("Out of credits"));

	await act(() => expect(captionMedia(song)).rejects.toThrow("Out of credits"));
});

it("asks for the words in the project's language", async () => {
	act(() => root.unmount());
	mount("es");
	generate.mockResolvedValue({ durationSec: 2, textTimestamps: heard });

	await act(() => captionMedia(song));

	expect(generate.mock.lastCall?.[0].inputs.attributes).toEqual({
		mediaUrl: song.url,
		language: "es",
	});
});
