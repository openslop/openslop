// @vitest-environment happy-dom

import { afterEach, expect, it, vi } from "vitest";
import { TooltipProvider } from "@/components/ui/tooltip";
import { element } from "@/lib/canvas/__tests__/_assets";
import { requireElement } from "@/lib/canvas/editor-ops";
import { flatAttributes } from "@/lib/canvas/element-attributes";
import { ProjectStoreProvider } from "@/lib/project/project-store-provider";
import { createProjectStore } from "@/lib/project/store";
import { account } from "@/lib/user/__tests__/_account";
import { AccountStoreProvider } from "@/lib/user/account-store-provider";
import {
	chooseModel,
	mountOnCanvas,
	openMenu,
} from "@/app/components/canvas/__tests__/_mount";
import { ModelAttribute } from "../model-attribute";

vi.mock("@/app/components/models/use-provider-keys", () => ({
	useProviderKeyLookup: () => (provider: string) => ({ provider }),
}));
vi.mock("@/lib/settings/use-settings", () => ({
	useSettings: () => ({ open: () => {} }),
}));

let canvas: ReturnType<typeof mountOnCanvas>;
afterEach(() => canvas.unmount());

it("puts the model picked on its own element, leaving the others on theirs", async () => {
	const onSeedream = { provider: "openslop", model: "Seedream 5 Lite" };
	const fox = element("fox", "image", "a red fox", onSeedream);
	const owl = element("owl", "image", "a snowy owl", onSeedream);
	canvas = mountOnCanvas([fox, owl]);
	canvas.render(
		<ProjectStoreProvider store={createProjectStore()}>
			<AccountStoreProvider account={account}>
				<TooltipProvider>
					<ModelAttribute element={fox} label="Model" />
				</TooltipProvider>
			</AccountStoreProvider>
		</ProjectStoreProvider>,
	);

	await openMenu('button[aria-label="Model: Seedream 5 Lite (OpenSlop)"]');
	await chooseModel("Runware", "Grok Imagine 2.0");

	const [picked] = requireElement(canvas.editor, "fox");
	const [other] = requireElement(canvas.editor, "owl");
	expect(flatAttributes(picked)).toMatchObject({
		provider: "runware",
		model: "Grok Imagine 2.0",
	});
	expect(flatAttributes(other)).toMatchObject(onSeedream);
});
