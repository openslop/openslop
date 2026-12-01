/**
 * Memoizes by key. Rejections are discarded to enable retries. With `max`, only
 * the most recently used keys are kept; without it every key is kept.
 */
export function memoAsync<A extends unknown[], T>(
	make: (...args: A) => Promise<T>,
	keyOf: (...args: A) => string,
	{ max = Infinity }: { max?: number } = {},
): (...args: A) => Promise<T> {
	const cache = new Map<string, Promise<T>>();
	return (...args) => {
		const key = keyOf(...args);
		const promise =
			cache.get(key) ??
			make(...args).catch((error: unknown) => {
				cache.delete(key);
				throw error;
			});
		cache.delete(key);
		cache.set(key, promise);
		if (cache.size > max) {
			const [oldest] = cache.keys();
			cache.delete(oldest);
		}
		return promise;
	};
}
