/** Has the browser ask before leaving while `unsafe` says work would be lost. */
export function warnBeforeUnload(unsafe: () => boolean): () => void {
	const onBeforeUnload = (event: BeforeUnloadEvent) => {
		if (unsafe()) event.preventDefault();
	};
	window.addEventListener("beforeunload", onBeforeUnload);
	return () => window.removeEventListener("beforeunload", onBeforeUnload);
}
