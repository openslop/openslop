// Touch has no hover, so there the controls always show; focus or an open menu keeps them up too.
export const REVEAL_ON_HOVER = {
	tile: "opacity-0 transition-opacity duration-200 group-hover/tile:opacity-100 focus-within:opacity-100 has-aria-expanded:opacity-100 pointer-coarse:opacity-100",
	card: "opacity-0 transition-opacity duration-200 group-hover/card:opacity-100 focus-within:opacity-100 has-aria-expanded:opacity-100 pointer-coarse:opacity-100",
	scene:
		"opacity-0 transition-opacity duration-200 group-hover/scene:opacity-100 focus-within:opacity-100 has-aria-expanded:opacity-100 pointer-coarse:opacity-100",
	insert:
		"opacity-0 transition-opacity duration-200 group-hover/insert:opacity-100 focus-within:opacity-100 has-aria-expanded:opacity-100 pointer-coarse:opacity-100",
} as const;
