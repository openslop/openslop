type Watchable = { subscribe: (listener: () => void) => () => void };

/** Resolves once `isMet`, checked now and on every change. */
export const until = <T extends Watchable>(
	source: T,
	isMet: (source: T) => boolean,
): Promise<void> =>
	new Promise((resolve) => {
		const check = () => {
			if (!isMet(source)) return;
			unsubscribe();
			resolve();
		};
		const unsubscribe = source.subscribe(check);
		check();
	});
