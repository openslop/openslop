import { describe, expect, it } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import LoginPage from "../page";

const render = async (search: Record<string, string>) =>
	renderToStaticMarkup(
		await LoginPage({ searchParams: Promise.resolve(search) }),
	);

describe("LoginPage", () => {
	it("tells the user when a sign-in failed", async () => {
		const html = await render({ error: "auth_callback_failed" });
		expect(html).toContain('role="alert"');
	});

	it("renders no alert on a plain visit", async () => {
		expect(await render({})).not.toContain('role="alert"');
	});
});
