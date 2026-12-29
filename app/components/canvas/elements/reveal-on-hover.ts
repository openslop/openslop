// Touch screens have no hover, so the controls always show there. Focus or an open menu keeps them showing too.
const REVEAL =
	"opacity-0 transition-opacity duration-200 focus-within:opacity-100 has-aria-expanded:opacity-100 pointer-coarse:opacity-100";

export const REVEAL_ON_HOVER = {
	tile: `${REVEAL} group-hover/tile:opacity-100`,
	card: `${REVEAL} group-hover/card:opacity-100`,
	scene: `${REVEAL} group-hover/scene:opacity-100`,
	insert: `${REVEAL} group-hover/insert:opacity-100`,
	version: `${REVEAL} group-hover/version:opacity-100`,
	project: `${REVEAL} group-hover/project:opacity-100`,
} as const;
