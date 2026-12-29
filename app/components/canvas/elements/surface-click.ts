const CONTROLS = 'button, input, label, [role="slider"], [role="spinbutton"]';

/** A portal's clicks bubble to the surface through React from outside its DOM. */
export const isSurfaceClick = (surface: Element, target: EventTarget) =>
	target instanceof Element &&
	surface.contains(target) &&
	!target.closest(CONTROLS);
