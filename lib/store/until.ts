/** Resolves once `isMet`, checked now and on every change. */
export const until = (
	subscribe: (listener: () => void) => () => void,
	isMet: () => boolean,
): Promise<void> =>
	new Promise((resolve) => {
		const check = () => {
			if (!isMet()) return;
			unsubscribe();
			resolve();
		};
		const unsubscribe = subscribe(check);
		check();
	});
