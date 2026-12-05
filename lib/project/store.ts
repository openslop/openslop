import merge from "lodash/merge";
import { z } from "zod";
import { immer } from "zustand/middleware/immer";
import { createStore, type StoreApi } from "zustand/vanilla";
import {
	connectorModelsSchema,
	type ConnectorModels,
} from "@/lib/connectors/models";
import type { Caption } from "@remotion/captions";
import {
	FailedMediaSchema,
	libraryEntries,
	MediaItemSchema,
	requireMedia,
	toLibraryEntries,
	type NewFailedMedia,
	type NewMedia,
} from "./media";
import {
	ScriptSettingsSchema,
	type DeepPartial,
	type ScriptSettings,
} from "./types";
import { VideoSettingsSchema, type VideoSettings } from "./video-settings";

/** Everything else the project holds is on the canvas. Parsing fills every default. */
export const ProjectDataSchema = z.object({
	title: z.string().default(""),
	videoSettings: VideoSettingsSchema.default(() =>
		VideoSettingsSchema.parse({}),
	),
	scriptSettings: ScriptSettingsSchema.default(() =>
		ScriptSettingsSchema.parse({}),
	),
	/** The models this project pins per connector type, ahead of the account's. */
	models: connectorModelsSchema.default({}),
	media: z.array(MediaItemSchema).default([]),
	failedMedia: z.array(FailedMediaSchema).default([]),
});

export type ProjectData = z.infer<typeof ProjectDataSchema>;

export type ProjectContext = ProjectData & {
	setTitle: (title: string) => void;
	updateVideoSettings: (partial: DeepPartial<VideoSettings>) => void;
	updateScriptSettings: (settings: Partial<ScriptSettings>) => void;
	updateModels: (models: ConnectorModels) => void;
	addMedia: (uploads: NewMedia[]) => void;
	addFailedMedia: (failure: NewFailedMedia) => void;
	setMediaCaptions: (url: string, captions: Caption[] | undefined) => void;
	removeMedia: (name: string) => void;
	reset: () => void;
};

export type ProjectStore = StoreApi<ProjectContext>;

const freshProject = (): ProjectData => ProjectDataSchema.parse({});

export const extractStoreSnapshot = (store: ProjectStore): ProjectData =>
	ProjectDataSchema.parse(store.getState());

export function createProjectStore(
	initial: ProjectData = freshProject(),
): ProjectStore {
	return createStore<ProjectContext>()(
		immer((set) => ({
			...initial,
			setTitle: (title) => set({ title }),
			updateVideoSettings: (partial) =>
				set((state) => {
					merge(state.videoSettings, partial);
				}),
			updateScriptSettings: (settings) =>
				set((state) => {
					Object.assign(state.scriptSettings, settings);
				}),
			updateModels: (models) =>
				set((state) => {
					Object.assign(state.models, models);
				}),
			addMedia: (uploads) =>
				set((state) => {
					state.media.push(
						...toLibraryEntries(
							libraryEntries(state.media, state.failedMedia),
							uploads,
						),
					);
				}),
			addFailedMedia: (failure) =>
				set((state) => {
					state.failedMedia.push(
						...toLibraryEntries(
							libraryEntries(state.media, state.failedMedia),
							[failure],
						),
					);
				}),
			setMediaCaptions: (url, captions) =>
				set((state) => {
					requireMedia(state.media, url).captions = captions;
				}),
			removeMedia: (name) =>
				set((state) => {
					state.media = state.media.filter((item) => item.name !== name);
					state.failedMedia = state.failedMedia.filter(
						(failure) => failure.name !== name,
					);
				}),
			reset: () => set(freshProject()),
		})),
	);
}
