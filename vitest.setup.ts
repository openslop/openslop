import { afterEach, vi } from "vitest";

vi.mock("server-only", () => ({}));

vi.mock("@/lib/api/logger", () => ({
	logger: { info: vi.fn(), warn: vi.fn(), error: vi.fn() },
}));

vi.mock(
	"@/app/components/canvas/elements/dither-renderer",
	async (importOriginal) => ({
		...(await importOriginal<
			typeof import("@/app/components/canvas/elements/dither-renderer")
		>()),
		animateDither: () => () => {},
		stillDither: () => () => {},
	}),
);

vi.mock("next/headers", async (importOriginal) => ({
	...(await importOriginal<typeof import("next/headers")>()),
	headers: async () => new Headers(),
}));

afterEach(() => {
	vi.useRealTimers();
});

Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true });
