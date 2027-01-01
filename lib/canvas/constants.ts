export const ZERO_WIDTH_SPACE = "\u200B";

/** Drops the zero-width leaf that guards an element from backspace deletion: it is structure, not authored text. */
export const withoutCaretMarker = (text: string): string =>
	text.replaceAll(ZERO_WIDTH_SPACE, "");

export const sceneLabel = (sceneNumber: number): string =>
	`Scene ${sceneNumber}`;

/** The line a serialized script puts between one scene and the next. */
export const sceneMarker = (sceneNumber: number): string =>
	`\n--- ${sceneLabel(sceneNumber)} ---\n`;
/** A marker line inside an element is its text, and the next tag after it closes that element. */
export const SCENE_MARKER_PATTERN = /^---\s*Scene\s+\d+\s*---\s*$(?![^<]*<\/)/m;
