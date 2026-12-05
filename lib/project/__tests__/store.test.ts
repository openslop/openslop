import { describe, expect, it } from "vitest";
import { DEFAULT_CAPTION_STYLE } from "@/lib/captions/caption-style";
import {
	createProjectStore,
	extractStoreSnapshot,
	ProjectDataSchema,
} from "../store";
import { ScriptSettingsSchema } from "../types";
import { VideoSettingsSchema } from "../video-settings";
import { readyMedia } from "../media";
import { toCaption } from "@/lib/captions/word-captions";

const RUNWARE = { provider: "runware", model: "Seedream 5 Lite" } as const;
const SLOP = { provider: "openslop", model: "Seedream 5 Lite" } as const;
const CLAUDE = { provider: "anthropic", model: "claude-sonnet" } as const;

describe("project store", () => {
	it("updateVideoSettings deep-merges, so sibling caption style fields are preserved", () => {
		const store = createProjectStore();
		const before = store.getState().videoSettings.captionStyle;
		store.getState().updateVideoSettings({ transitionType: "fade" });
		store.getState().updateVideoSettings({ captionStyle: { fontSize: 99 } });

		expect(store.getState().videoSettings).toMatchObject({
			transitionType: "fade",
			captionStyle: { ...before, fontSize: 99 },
		});
	});

	it("updateModels pins a connector's model and keeps the others", () => {
		const store = createProjectStore();
		store.getState().updateModels({ image: RUNWARE, llm: CLAUDE });
		store.getState().updateModels({ image: SLOP });

		expect(store.getState().models).toEqual({ image: SLOP, llm: CLAUDE });
	});

	it("updateScriptSettings changes the settings it names and keeps the others", () => {
		const store = createProjectStore();
		store
			.getState()
			.updateScriptSettings({ language: "fr", template: "pov-life" });
		store.getState().updateScriptSettings({ length: "under-1m" });

		expect(store.getState().scriptSettings).toEqual(
			ScriptSettingsSchema.parse({
				language: "fr",
				template: "pov-life",
				length: "under-1m",
			}),
		);
	});

	it("reset returns the store to a blank project", () => {
		const store = createProjectStore();
		store.getState().updateVideoSettings({
			aspectRatio: "9:16",
			captions: false,
		});
		store.getState().updateModels({ image: RUNWARE });
		store.getState().updateScriptSettings({ language: "fr" });

		store.getState().reset();

		expect(store.getState().videoSettings).toEqual(
			VideoSettingsSchema.parse({}),
		);
		expect(store.getState().scriptSettings).toEqual(
			ScriptSettingsSchema.parse({}),
		);
		expect(store.getState().models).toEqual({});
	});
});

describe("store snapshot", () => {
	it("extracts a method-free snapshot, detached from its store", () => {
		const store = createProjectStore();
		const snapshot = extractStoreSnapshot(store);

		store.getState().updateVideoSettings({ aspectRatio: "9:16" });
		store.getState().updateModels({ image: RUNWARE });
		store.getState().updateScriptSettings({ language: "fr" });

		expect(snapshot).toEqual({
			title: "",
			videoSettings: VideoSettingsSchema.parse({}),
			scriptSettings: ScriptSettingsSchema.parse({}),
			models: {},
			media: [],
		});
	});

	it("keeps a failed generation among the media, named apart, until removed", () => {
		const store = createProjectStore();
		store
			.getState()
			.addMedia([{ kind: "image", name: "image", url: "https://blob/a" }]);

		store
			.getState()
			.addMedia([
				{ state: "failed", kind: "image", name: "image", error: "No credits" },
			]);

		expect(store.getState().media[1]).toEqual({
			state: "failed",
			name: "image-2",
			kind: "image",
			error: "No credits",
			createdAt: expect.any(String),
		});
		expect(readyMedia(store.getState().media)).toHaveLength(1);

		store.getState().removeMedia("image-2");

		expect(store.getState().media).toHaveLength(1);
	});

	it("reads media saved before it had a state as ready", () => {
		const saved = { name: "cat", kind: "image", url: "https://blob/a" };

		expect(ProjectDataSchema.parse({ media: [saved] }).media).toEqual([
			{ ...saved, state: "ready" },
		]);
	});

	it("addMedia keeps an upload and removeMedia drops it", () => {
		const store = createProjectStore();
		store
			.getState()
			.addMedia([{ kind: "image", name: "cat.png", url: "https://blob/a" }]);

		expect(store.getState().media).toEqual([
			{
				state: "ready",
				name: "cat",
				kind: "image",
				url: "https://blob/a",
				createdAt: expect.any(String),
			},
		]);

		store.getState().removeMedia("cat");

		expect(store.getState().media).toEqual([]);
	});

	it("stores and removes captions on a media file", () => {
		const store = createProjectStore();
		const url = "https://blob/interview.mp4";
		const captions = [toCaption("hello", 0, 0.4)];
		store.getState().addMedia([{ kind: "video", name: "interview.mp4", url }]);

		store.getState().setMediaCaptions(url, captions);

		expect(readyMedia(store.getState().media)[0]?.captions).toEqual(captions);

		store.getState().setMediaCaptions(url, undefined);

		expect(readyMedia(store.getState().media)[0]?.captions).toBeUndefined();
	});

	it("round-trips through createProjectStore", () => {
		const source = createProjectStore();
		source.getState().updateVideoSettings({
			aspectRatio: "9:16",
			transitionType: "fade",
			captions: false,
		});
		source.getState().updateModels({ image: RUNWARE });
		source
			.getState()
			.updateScriptSettings({ language: "fr", template: "pov-life" });
		source.getState().setTitle("Moon Cat");

		const after = createProjectStore(extractStoreSnapshot(source)).getState();
		expect(after.videoSettings).toEqual(source.getState().videoSettings);
		expect(after.scriptSettings).toEqual(source.getState().scriptSettings);
		expect(after.models).toEqual({ image: RUNWARE });
		expect(after.title).toBe("Moon Cat");
	});
});

describe("ProjectDataSchema", () => {
	it("completes partial settings", () => {
		const parsed = ProjectDataSchema.parse({
			videoSettings: { aspectRatio: "9:16", transitionType: "fade" },
			scriptSettings: { length: "under-1m" },
		});

		expect(parsed.videoSettings).toEqual({
			aspectRatio: "9:16",
			transitionType: "fade",
			captions: true,
			captionStyle: DEFAULT_CAPTION_STYLE,
			filmGrain: false,
			rgbSplit: false,
		});
		expect(parsed.scriptSettings).toEqual(
			ScriptSettingsSchema.parse({ length: "under-1m" }),
		);
	});

	it("throws on a structurally invalid row", () => {
		expect(() =>
			ProjectDataSchema.parse({ videoSettings: { aspectRatio: 42 } }),
		).toThrow();
	});
});
