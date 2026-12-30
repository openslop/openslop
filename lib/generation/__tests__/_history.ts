import { vi } from "vitest";
import type { ElementVersionStorage } from "../history";

export const AT = "2026-01-01T00:00:00.000Z";

/** Storage that dates every write like the database does: the first run's. */
export const storageOf = (
	read: ElementVersionStorage["read"] = () => Promise.resolve([]),
): ElementVersionStorage => ({
	read,
	write: vi.fn((committed) => Promise.resolve({ ...committed, createdAt: AT })),
	copy: vi.fn(() => Promise.resolve([])),
});
