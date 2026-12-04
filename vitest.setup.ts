import { vi } from "vitest";

vi.mock("server-only", () => ({}));

vi.mock("@/lib/supabase/client", () => ({
	createClient: () => ({
		auth: {
			getSession: () => Promise.resolve({ data: { session: null } }),
		},
	}),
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

Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true });
