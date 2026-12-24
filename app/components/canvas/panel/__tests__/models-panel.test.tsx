// @vitest-environment happy-dom

import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { TooltipProvider } from "@/components/ui/tooltip";
import { ProjectStoreProvider } from "@/lib/project/project-store-provider";
import { createProjectStore, type ProjectStore } from "@/lib/project/store";
import { AccountSchema } from "@/lib/user/account";
import { AccountStoreProvider } from "@/lib/user/account-store-provider";
import {
	chooseModel,
	clickButton,
	mountOnCanvas,
	openMenu,
} from "@/app/components/canvas/__tests__/_mount";
import { ModelsPanel } from "../models-panel";

const updateUser = vi.hoisted(() => vi.fn(async () => ({ error: null })));
vi.mock("@/lib/supabase/client", () => ({
	createClient: () => ({ auth: { updateUser } }),
}));
vi.mock("@/app/components/models/use-provider-keys", () => ({
	useProviderKeyLookup: () => (provider: string) => ({ provider }),
}));
vi.mock("@/lib/settings/use-settings", () => ({
	useSettings: () => ({ open: () => {} }),
}));

const INK_WHISPER = { provider: "cartesia", model: "Ink Whisper" };
const account = {
	...AccountSchema.parse({
		id: "ada",
		email: "ada@example.com",
		user_metadata: {},
	}),
	providerKeys: [],
};

let store: ProjectStore;
let canvas: ReturnType<typeof mountOnCanvas>;

beforeEach(() => {
	store = createProjectStore();
	canvas = mountOnCanvas();
	canvas.render(
		<ProjectStoreProvider store={store}>
			<AccountStoreProvider account={account}>
				<TooltipProvider>
					<ModelsPanel />
				</TooltipProvider>
			</AccountStoreProvider>
		</ProjectStoreProvider>,
	);
});

afterEach(() => canvas.unmount());

const pickInkWhisperFor = async (scope: "Project" | "Account") => {
	await openMenu(`button[aria-label^="${scope} Captions model:"]`);
	await chooseModel("Cartesia", "Ink Whisper");
};

describe("ModelsPanel", () => {
	it("sets a project's default model without touching the account's", async () => {
		await pickInkWhisperFor("Project");

		expect(store.getState().models).toEqual({ captions: INK_WHISPER });
		expect(updateUser).not.toHaveBeenCalled();
	});

	it("saves an account's default model without pinning it to the project", async () => {
		await clickButton("Account");
		await pickInkWhisperFor("Account");

		expect(updateUser).toHaveBeenCalledWith({
			data: { models: { captions: INK_WHISPER } },
		});
		expect(store.getState().models).toEqual({});
	});
});
