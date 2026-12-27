// @vitest-environment happy-dom

import { afterEach, expect, it } from "vitest";
import { TooltipProvider } from "@/components/ui/tooltip";
import { element } from "@/lib/canvas/__tests__/_assets";
import { requireElement } from "@/lib/canvas/editor-ops";
import { flatAttributes } from "@/lib/canvas/element-attributes";
import { ProjectStoreProvider } from "@/lib/project/project-store-provider";
import { createProjectStore } from "@/lib/project/store";
import { account, providerKey } from "@/lib/user/__tests__/_account";
import { AccountStoreProvider } from "@/lib/user/account-store-provider";
import {
	chooseModel,
	mountOnCanvas,
	openMenu,
} from "@/app/components/canvas/__tests__/_mount";
import { ModelAttribute } from "../model-attribute";

let canvas: ReturnType<typeof mountOnCanvas>;
afterEach(() => canvas.unmount());

it("puts the model picked on its own element, leaving the others on theirs", async () => {
	const onMuse = { provider: "openslop", model: "Muse Image" };
	const fox = element("fox", "image", "a red fox", onMuse);
	const owl = element("owl", "image", "a snowy owl", onMuse);
	canvas = mountOnCanvas([fox, owl]);
	canvas.render(
		<ProjectStoreProvider store={createProjectStore()}>
			<AccountStoreProvider
				account={{ ...account, providerKeys: [providerKey("runware")] }}
			>
				<TooltipProvider>
					<ModelAttribute element={fox} label="Model" />
				</TooltipProvider>
			</AccountStoreProvider>
		</ProjectStoreProvider>,
	);

	await openMenu('button[aria-label="Model: Muse Image (OpenSlop)"]');
	await chooseModel("Runware", "Grok Imagine 2.0");

	const [picked] = requireElement(canvas.editor, "fox");
	const [other] = requireElement(canvas.editor, "owl");
	expect(flatAttributes(picked)).toMatchObject({
		provider: "runware",
		model: "Grok Imagine 2.0",
	});
	expect(flatAttributes(other)).toMatchObject(onMuse);
});
