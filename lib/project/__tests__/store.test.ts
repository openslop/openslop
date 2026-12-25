import { describe, expect, it } from "vitest";
import { DEFAULT_EFFORT } from "@/lib/connectors/llm/effort";
import {
	createProjectStore,
	extractStoreSnapshot,
	ProjectDataSchema,
} from "../store";
import { ScriptSettingsSchema } from "../types";
import { VideoSettingsSchema } from "../video-settings";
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
		store.getState().updateModels({ image: RUNWARE, text: CLAUDE });
		store.getState().updateModels({ image: SLOP });

		expect(store.getState().models).toEqual({ image: SLOP, text: CLAUDE });
	});

	it("keeps the effort Sloppy is set to", () => {
		const store = createProjectStore();

		store.getState().setEffort("high");

		expect(store.getState().effort).toBe("high");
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
			effort: DEFAULT_EFFORT,
			media: [],
		});
	});

	it("adds media after what the library holds and removes only the file it names", () => {
		const store = createProjectStore();
		const { addMedia, removeMedia } = store.getState();
		addMedia([{ kind: "image", name: "cat.png", url: "https://blob/cat" }]);
		addMedia([{ kind: "image", name: "dog.png", url: "https://blob/dog" }]);

		expect(store.getState().media).toMatchObject([
			{ name: "cat", url: "https://blob/cat" },
			{ name: "dog", url: "https://blob/dog" },
		]);

		removeMedia("cat");

		expect(store.getState().media).toMatchObject([
			{ name: "dog", url: "https://blob/dog" },
		]);
	});

	it("stores and removes captions on a media file", () => {
		const store = createProjectStore();
		const url = "https://blob/interview.mp4";
		const captions = [toCaption("hello", 0, 0.4)];
		store.getState().addMedia([{ kind: "video", name: "interview.mp4", url }]);

		store.getState().setMediaCaptions(url, captions);

		expect(store.getState().media[0]?.captions).toEqual(captions);

		store.getState().setMediaCaptions(url, undefined);

		expect(store.getState().media[0]?.captions).toBeUndefined();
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

		expect(parsed.videoSettings).toEqual(
			VideoSettingsSchema.parse({
				aspectRatio: "9:16",
				transitionType: "fade",
			}),
		);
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
