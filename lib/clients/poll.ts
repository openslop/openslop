import { ApiError, UnreachableError } from "./http";
import { sleep } from "@/lib/utils";

const POLL_INTERVAL_MS = 5000;
const MAX_SERVER_ERROR_POLLS = 24;
// As long as the server gives its longest job (video, 45 min).
const MAX_UNREACHABLE_POLLS = (45 * 60_000) / POLL_INTERVAL_MS;

function maxFailedPolls(error: unknown): number {
	if (error instanceof UnreachableError) return MAX_UNREACHABLE_POLLS;
	if (error instanceof ApiError && error.status >= 500)
		return MAX_SERVER_ERROR_POLLS;
	return 1;
}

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
			if (++failedStreak >= maxFailedPolls(error)) throw error;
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
