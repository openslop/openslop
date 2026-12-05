/** Controls and the prompt keep their own clicks; the rest of a card seeks to its element. */
const KEEPS_CLICK = [
	"button",
	"a[href]",
	"input",
	"select",
	"textarea",
	"[role='menu']",
	"[role='menuitem']",
	"[data-element-input]",
].join(", ");

/**
 * Whether a click on a card should seek to its element. A click that reaches the card
 * only through a portal, such as a popover's, is not on the card and does not count.
 */
export const isSeekClick = (
	target: EventTarget | null,
	card: HTMLElement,
): boolean => {
	if (!(target instanceof Element) || !card.contains(target)) return false;
	const keeper = target.closest(KEEPS_CLICK);
	return keeper === null || !card.contains(keeper);
};
