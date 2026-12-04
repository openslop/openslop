// Touch has no hover, so there the controls always show; focus or an open menu keeps them up too.
const REVEAL =
	"opacity-0 transition-opacity duration-200 focus-within:opacity-100 has-aria-expanded:opacity-100 pointer-coarse:opacity-100";

export const REVEAL_ON_HOVER = {
	tile: `${REVEAL} group-hover/tile:opacity-100`,
	card: `${REVEAL} group-hover/card:opacity-100`,
	scene: `${REVEAL} group-hover/scene:opacity-100`,
	insert: `${REVEAL} group-hover/insert:opacity-100`,
} as const;
