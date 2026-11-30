// @vitest-environment happy-dom

import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { toast } from "sonner";
import { apiFetch } from "@/lib/clients/http";
import { NewVersionToaster } from "../new-version-toaster";

vi.mock("sonner", () => ({ toast: { custom: vi.fn() } }));

let root: Root;

beforeEach(() => {
	vi.stubEnv("NEXT_DEPLOYMENT_ID", "dpl-1");
	vi.stubGlobal(
		"fetch",
		vi.fn(
			async () =>
				new Response(null, { headers: { "x-deployment-id": "dpl-2" } }),
		),
	);
	root = createRoot(document.body.appendChild(document.createElement("div")));
	act(() => root.render(<NewVersionToaster />));
});

afterEach(() => {
	act(() => root.unmount());
	vi.unstubAllGlobals();
});

describe("NewVersionToaster", () => {
	it("offers the new version once, so closing it sticks", async () => {
		await apiFetch("/api/render");
		await apiFetch("/api/render");

		expect(toast.custom).toHaveBeenCalledOnce();
	});
});
