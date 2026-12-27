import type { ProjectDocument } from "../project-document";
import type { SavedProject } from "../saved-project";
import { ProjectDataSchema } from "../store";

/** A saved project told apart by its script; the other fields ride along. */
export const content = (script: string): SavedProject => ({
	script,
	store: ProjectDataSchema.parse({}),
	generation: {},
});

/** A project document held in memory, opened on the given script. */
export function fakeDocument(script: string) {
	let live = content(script);
	const document: ProjectDocument & { current: () => SavedProject } = {
		current: () => live,
		read: () => ({ ...live, name: "Untitled", thumbnail_url: null }),
		write: (next) => {
			live = next;
		},
	};
	return document;
}
