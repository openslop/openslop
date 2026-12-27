/** Tries to close the page; true when the browser would ask first. */
export function leave(): boolean {
	const event = new Event("beforeunload", { cancelable: true });
	window.dispatchEvent(event);
	return event.defaultPrevented;
}
