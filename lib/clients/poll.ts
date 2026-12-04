import { ApiError, UnreachableError } from "./http";
import { sleep } from "@/lib/utils";

const POLL_INTERVAL_MS = 5000;
const MAX_FAILED_POLLS = 24;

const isTransient = (error: unknown) =>
	error instanceof UnreachableError ||
	(error instanceof ApiError && error.status >= 500);

/** Yields each answer; the server owns the deadline and fails expired jobs. */
export async function* pollUpdates<T>(
	poll: () => Promise<T>,
	intervalMs = POLL_INTERVAL_MS,
): AsyncGenerator<T, never> {
	let failedStreak = 0;
	for (;;) {
		try {
			yield await poll();
			failedStreak = 0;
		} catch (error) {
			if (!isTransient(error)) throw error;
			if (++failedStreak >= MAX_FAILED_POLLS) throw error;
		}
		await sleep(intervalMs);
	}
}

export async function awaitCompletion<T>(
	poll: () => Promise<T>,
	isDone: (result: T) => boolean,
	intervalMs = POLL_INTERVAL_MS,
): Promise<T> {
	const updates = pollUpdates(poll, intervalMs);
	for (;;) {
		const { value } = await updates.next();
		if (isDone(value)) return value;
	}
}
