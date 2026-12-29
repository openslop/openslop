// @vitest-environment happy-dom

import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { type } from "@/app/components/canvas/__tests__/_mount";
import { PROVIDER_CATALOG } from "@/lib/connectors/provider-catalog";
import { ProviderKeyForm } from "../provider-key-form";

const saveKey = vi.fn();

vi.mock("@/lib/user/use-account", () => ({
	useAccount: () => saveKey,
}));

const container = document.body.appendChild(document.createElement("div"));
let root: Root;
const onSaved = vi.fn();

beforeEach(() => {
	root = createRoot(container);
	act(() =>
		root.render(
			<ProviderKeyForm
				provider="elevenlabs"
				onSaved={onSaved}
				onCancel={vi.fn()}
			/>,
		),
	);
});

afterEach(() => {
	act(() => root.unmount());
});

const submit = () =>
	act(async () => {
		container
			.querySelector("form")
			?.dispatchEvent(new Event("submit", { bubbles: true, cancelable: true }));
	});

describe("ProviderKeyForm", () => {
	it("marks the field invalid and ties it to the announced rejection", async () => {
		saveKey.mockResolvedValue({ ok: false, error: "The vendor refused it" });

		await submit();

		const alert = container.querySelector('[role="alert"]');
		const input = container.querySelector("input");
		expect(alert?.textContent).toBe("The vendor refused it");
		expect(input?.getAttribute("aria-invalid")).toBe("true");
		expect(input?.getAttribute("aria-describedby")).toBe(alert?.id);
		expect(onSaved).not.toHaveBeenCalled();
	});

	it("clears the rejection once the key is edited", async () => {
		saveKey.mockResolvedValue({ ok: false, error: "The vendor refused it" });
		await submit();

		const input = container.querySelector("input");
		if (!input) throw new Error("no key field");
		await type(input, "sk-another-key");

		expect(container.querySelector('[role="alert"]')).toBeNull();
		expect(input.getAttribute("aria-invalid")).toBe("false");
	});

	it("saves the pasted key without its stray whitespace, then closes the form", async () => {
		saveKey.mockResolvedValue({ ok: true });
		const input = container.querySelector("input");
		if (!input) throw new Error("no key field");

		await type(input, "  sk-pasted-key-1234\n");
		await submit();

		expect(saveKey).toHaveBeenCalledExactlyOnceWith(
			"elevenlabs",
			"sk-pasted-key-1234",
		);
		expect(onSaved).toHaveBeenCalledOnce();
	});

	it("describes the field with the provider's key hint, alongside a rejection", async () => {
		act(() =>
			root.render(<ProviderKeyForm provider="alibaba" onSaved={onSaved} />),
		);
		saveKey.mockResolvedValue({ ok: false, error: "The vendor refused it" });
		await submit();

		const input = container.querySelector("input");
		const described = (input?.getAttribute("aria-describedby") ?? "")
			.split(" ")
			.map((id) => document.getElementById(id)?.textContent);
		expect(described).toEqual([
			PROVIDER_CATALOG.alibaba.keyHint,
			"The vendor refused it",
		]);
	});
});
