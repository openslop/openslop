const KEEPS_CLICK = [
	"button",
	"a[href]",
	"input",
	"select",
	"textarea",
	"[role='slider']",
	"[role='menu']",
	"[role='menuitem']",
	"[data-element-input]",
].join(", ");

// Portal content bubbles to the card in React but sits outside its DOM.
export const isSeekClick = (
	target: EventTarget | null,
	card: HTMLElement,
): boolean => {
	if (!(target instanceof Element) || !card.contains(target)) return false;
	const keeper = target.closest(KEEPS_CLICK);
	return keeper === null || !card.contains(keeper);
};
