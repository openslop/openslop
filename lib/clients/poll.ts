import { ApiError, UnreachableError } from "./http";
import { sleep } from "@/lib/utils";

const FIRST_WAIT_MS = 1000;
const LONGEST_WAIT_MS = 5000;
const WAIT_GROWTH = 1.2;
const MAX_FAILED_POLLS = 24;

const isTransient = (error: unknown) =>
	error instanceof UnreachableError ||
	(error instanceof ApiError && error.status >= 500);

/** Yields each answer; the server owns the deadline and fails expired jobs. */
export async function* pollUpdates<T>(
	poll: () => Promise<T>,
): AsyncGenerator<T, never> {
	let waitMs = FIRST_WAIT_MS;
	let failedStreak = 0;
	for (;;) {
		try {
			yield await poll();
			failedStreak = 0;
		} catch (error) {
			if (!isTransient(error)) throw error;
			if (++failedStreak >= MAX_FAILED_POLLS) throw error;
		}
		await sleep(waitMs);
		waitMs = Math.min(waitMs * WAIT_GROWTH, LONGEST_WAIT_MS);
	}
}

export async function awaitCompletion<T>(
	poll: () => Promise<T>,
	isDone: (result: T) => boolean,
): Promise<T> {
	const updates = pollUpdates(poll);
	for (;;) {
		const { value } = await updates.next();
		if (isDone(value)) return value;
	}
}
