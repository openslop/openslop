import { beforeEach, describe, expect, it, vi } from "vitest";

const { signInWithOtp, signInWithOAuth, signOutFn } = vi.hoisted(() => ({
	signInWithOtp: vi.fn(),
	signInWithOAuth: vi.fn(),
	signOutFn: vi.fn(),
}));

vi.mock("@/lib/supabase/client", () => ({
	createClient: () => ({
		auth: {
			signInWithOtp,
			signInWithOAuth,
			signOut: signOutFn,
		},
	}),
}));

import { sendMagicLink, signInWithGoogle, signOut } from "../session";

const CALLBACK = "https://app.test/auth/callback";

beforeEach(() => {
	signInWithOtp.mockResolvedValue({ error: null });
	signInWithOAuth.mockResolvedValue({ error: null });
	vi.stubGlobal("window", {
		location: { origin: "https://app.test", search: "" },
	});
});

describe("sendMagicLink", () => {
	it("forwards shouldCreateUser when supplied", async () => {
		await sendMagicLink({ email: "a@b.com", shouldCreateUser: false });
		expect(signInWithOtp).toHaveBeenCalledWith({
			email: "a@b.com",
			options: { emailRedirectTo: CALLBACK, shouldCreateUser: false },
		});
	});

	it("throws the Supabase error", async () => {
		const error = new Error("rate limited");
		signInWithOtp.mockResolvedValue({ error });

		await expect(sendMagicLink({ email: "a@b.com" })).rejects.toBe(error);
	});
});

describe("signInWithGoogle", () => {
	it("requests the Google provider with the callback redirect", async () => {
		await signInWithGoogle();

		expect(signInWithOAuth).toHaveBeenCalledWith({
			provider: "google",
			options: { redirectTo: CALLBACK },
		});
	});

	it("brings the user back to the page login was asked from", async () => {
		vi.stubGlobal("window", {
			location: {
				origin: "https://app.test",
				search: "?next=%2Foauth%2Fconsent%3Fauthorization_id%3Da1",
			},
		});
		await signInWithGoogle();

		expect(signInWithOAuth).toHaveBeenCalledWith({
			provider: "google",
			options: {
				redirectTo: `${CALLBACK}?next=%2Foauth%2Fconsent%3Fauthorization_id%3Da1`,
			},
		});
	});

	it("throws when the provider redirect fails", async () => {
		signInWithOAuth.mockResolvedValue({ error: new Error("oauth down") });

		await expect(signInWithGoogle()).rejects.toThrow("oauth down");
	});
});

describe("signOut", () => {
	it("leaves the user's other devices and agents signed in", async () => {
		signOutFn.mockResolvedValue({ error: null });

		await signOut();

		expect(signOutFn).toHaveBeenCalledWith({ scope: "local" });
	});

	it("throws when the session cannot be cleared", async () => {
		signOutFn.mockResolvedValue({ error: new Error("network") });

		await expect(signOut()).rejects.toThrow("network");
	});
});
