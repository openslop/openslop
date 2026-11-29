const unsavedWork = new Set<() => Promise<boolean>>();

export function holdReloadFor(settle: () => Promise<boolean>): () => void {
	unsavedWork.add(settle);
	return () => unsavedWork.delete(settle);
}

/** Reloads once every holder has saved; stays put if one couldn't, which has said why. */
export async function reloadWhenSaved(): Promise<void> {
	const saved = await Promise.all(
		Array.from(unsavedWork, (settle) => settle()),
	);
	if (saved.every(Boolean)) location.reload();
}
