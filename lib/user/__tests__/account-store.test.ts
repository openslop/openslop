import { describe, expect, it, vi } from "vitest";
import type { ConnectorModels } from "@/lib/connectors/models";
import type { ModelRef } from "@/lib/connectors/types";
import { createAccountStore } from "../account-store";
import { account, providerKey } from "./_account";

const apiJson = vi.fn();
vi.mock("@/lib/clients/http", () => ({
	apiJson: (...args: unknown[]) => apiJson(...args),
}));

const updateUser = vi.fn();
vi.mock("@/lib/supabase/client", () => ({
	createClient: () => ({ auth: { updateUser } }),
}));

const providers = (store: ReturnType<typeof createAccountStore>) =>
	store.getState().providerKeys.map((row) => row.provider);

describe("createAccountStore", () => {
	it("starts from the rows the server read", () => {
		const store = createAccountStore({
			...account,
			providerKeys: [providerKey("openslop")],
		});
		expect(providers(store)).toEqual(["openslop"]);
	});

	// The server answers every key change with the whole list, so the store never merges.
	it("replaces the rows with each answer and reports the validation", async () => {
		const store = createAccountStore(account);
		apiJson.mockResolvedValueOnce({
			providerKeys: [providerKey("openslop"), providerKey("anthropic")],
			validation: { ok: false, error: "nope" },
		});

		const result = await store.getState().saveKey("anthropic", "sk-12345678");

		expect(result).toEqual({ ok: false, error: "nope" });
		expect(providers(store)).toEqual(["openslop", "anthropic"]);
	});

	it("saves the key the user typed under the provider they typed it for", async () => {
		const store = createAccountStore(account);
		apiJson.mockImplementationOnce(async (_url, _schema, { body }) => ({
			providerKeys: [providerKey(body.provider)],
			validation:
				body.apiKey === "sk-12345678"
					? { ok: true }
					: { ok: false, error: "nope" },
		}));

		const result = await store.getState().saveKey("anthropic", "sk-12345678");

		expect(result).toEqual({ ok: true });
		expect(providers(store)).toEqual(["anthropic"]);
	});
});

describe("createAccountStore model defaults", () => {
	type UpdateResult = { error: { message: string } | null };
	const ok: UpdateResult = { error: null };
	const text: ModelRef = { provider: "anthropic", model: "claude-opus" };
	const speech: ModelRef = { provider: "elevenlabs", model: "multilingual-v2" };
	const payload = (models: ConnectorModels) => ({ data: { models } });
	const store = (models: ConnectorModels = {}) =>
		createAccountStore({ ...account, models });

	it("runs overlapping picks one at a time, each on the previous result", async () => {
		const s = store();
		const first = Promise.withResolvers<UpdateResult>();
		const second = Promise.withResolvers<UpdateResult>();
		updateUser
			.mockReturnValueOnce(first.promise)
			.mockReturnValueOnce(second.promise);

		const a = s.getState().setModels({ text });
		const b = s.getState().setModels({ speech });
		expect(updateUser).toHaveBeenCalledTimes(1);

		first.resolve(ok);
		await a;
		expect(updateUser).toHaveBeenLastCalledWith(payload({ text, speech }));

		second.resolve(ok);
		await b;
		expect(s.getState().models).toEqual({ text, speech });
	});

	it("applies a reset queued behind a pick after it", async () => {
		const s = store();
		updateUser.mockResolvedValue(ok);

		await Promise.all([
			s.getState().setModels({ text }),
			s.getState().resetModels(),
		]);

		expect(s.getState().models).toEqual({});
		expect(updateUser.mock.calls).toEqual([[payload({ text })], [payload({})]]);
	});

	it("rejects a failed persist, leaves the store as is, and still runs the next", async () => {
		const s = store();
		updateUser
			.mockResolvedValueOnce({ error: { message: "boom" } })
			.mockResolvedValueOnce(ok);

		const a = s.getState().setModels({ text });
		const b = s.getState().setModels({ speech });

		await expect(a).rejects.toThrow("Failed to save your account: boom");
		await b;
		expect(s.getState().models).toEqual({ speech });
	});
});

describe("createAccountStore concurrency limits", () => {
	const ok = { error: null };

	it("saves a change on top of the ones already made", async () => {
		const s = createAccountStore({
			...account,
			concurrencyLimits: { video: 5 },
		});
		updateUser.mockResolvedValue(ok);

		await s.getState().setConcurrencyLimits({ image: 2 });

		expect(updateUser).toHaveBeenLastCalledWith({
			data: { concurrencyLimits: { video: 5, image: 2 } },
		});
		expect(s.getState().concurrencyLimits).toEqual({ video: 5, image: 2 });
	});

	it("runs quick changes one at a time, so none overwrites another", async () => {
		const s = createAccountStore(account);
		const first = Promise.withResolvers<typeof ok>();
		updateUser.mockReturnValueOnce(first.promise).mockResolvedValueOnce(ok);

		const a = s.getState().setConcurrencyLimits({ video: 4 });
		const b = s.getState().setConcurrencyLimits({ music: 2 });
		first.resolve(ok);
		await Promise.all([a, b]);

		expect(updateUser).toHaveBeenLastCalledWith({
			data: { concurrencyLimits: { video: 4, music: 2 } },
		});
		expect(s.getState().concurrencyLimits).toEqual({ video: 4, music: 2 });
	});

	it("adds up quick steps, each from the limit the one before it saved", async () => {
		const s = createAccountStore(account);
		const first = Promise.withResolvers<typeof ok>();
		updateUser.mockReturnValueOnce(first.promise).mockResolvedValue(ok);

		const a = s.getState().stepConcurrencyLimit("video", 1);
		const b = s.getState().stepConcurrencyLimit("video", 1);
		first.resolve(ok);
		await Promise.all([a, b]);

		expect(s.getState().concurrencyLimits).toEqual({ video: 5 });
	});

	it("keeps a step inside the range", async () => {
		const s = createAccountStore({
			...account,
			concurrencyLimits: { video: 10 },
		});
		updateUser.mockResolvedValue(ok);

		await s.getState().stepConcurrencyLimit("video", 1);
		await s.getState().stepConcurrencyLimit("speech", -1);

		expect(s.getState().concurrencyLimits).toEqual({ video: 10, speech: 1 });
	});

	it("resets to the defaults by saving no changes", async () => {
		const s = createAccountStore({
			...account,
			concurrencyLimits: { video: 5 },
		});
		updateUser.mockResolvedValue(ok);

		await s.getState().resetConcurrencyLimits();

		expect(updateUser).toHaveBeenLastCalledWith({
			data: { concurrencyLimits: {} },
		});
		expect(s.getState().concurrencyLimits).toEqual({});
	});

	it("rejects a failed save and keeps the limits as they were", async () => {
		const s = createAccountStore(account);
		updateUser.mockResolvedValueOnce({ error: { message: "boom" } });

		await expect(
			s.getState().setConcurrencyLimits({ video: 4 }),
		).rejects.toThrow("Failed to save your account: boom");
		expect(s.getState().concurrencyLimits).toEqual({});
	});

	it("leaves the model defaults alone", async () => {
		const models = {
			text: { provider: "anthropic", model: "claude-opus" },
		} as const;
		const s = createAccountStore({ ...account, models });
		updateUser.mockResolvedValue(ok);

		await s.getState().setConcurrencyLimits({ video: 4 });

		expect(s.getState().models).toEqual(models);
	});
});
