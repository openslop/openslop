function floorSeconds(seconds: number): number {
	return Math.floor(Math.max(0, seconds));
}

export function formatTime(seconds: number): string {
	const total = floorSeconds(seconds);
	const minutes = Math.floor(total / 60);
	return `${minutes}:${String(total % 60).padStart(2, "0")}`;
}

export function formatTimeRange(start: number, duration: number): string {
	return `${formatTime(start)}–${formatTime(start + duration)}`;
}

// Floors both ends like formatTimeRange, so the badge and the range never disagree.
export function formatRangeDuration(start: number, duration: number): string {
	return `${floorSeconds(start + duration) - floorSeconds(start)}s`;
}
