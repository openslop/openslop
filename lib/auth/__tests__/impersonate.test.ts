import { describe, expect, it, vi } from "vitest";
import { impersonateUser } from "../impersonate";

describe("impersonateUser", () => {
	it("GETs the impersonate route with the email query param", async () => {
		const fetchMock = vi.fn().mockResolvedValue({ ok: true });
		vi.stubGlobal("fetch", fetchMock);

		await impersonateUser("user@example.com");

		expect(fetchMock).toHaveBeenCalledWith(
			"/api/dev/impersonate?email=user%40example.com",
			{ method: "GET" },
		);
	});
});
