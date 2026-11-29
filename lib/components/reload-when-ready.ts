const holders = new Set<() => Promise<boolean>>();

export function holdReloadFor(ready: () => Promise<boolean>): () => void {
	holders.add(ready);
	return () => holders.delete(ready);
}

/** Reloads once every holder is ready; stays put if one isn't, which has said why. */
export async function reloadWhenReady(): Promise<void> {
	const ready = await Promise.all(Array.from(holders, (isReady) => isReady()));
	if (ready.every(Boolean)) location.reload();
}
