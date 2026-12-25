import { renderToStaticMarkup } from "react-dom/server";
import { expect, it } from "vitest";
import { ProjectStoreProvider } from "@/lib/project/project-store-provider";
import { createProjectStore, ProjectDataSchema } from "@/lib/project/store";
import { AccountSchema } from "@/lib/user/account";
import { AccountStoreProvider } from "@/lib/user/account-store-provider";
import { listModels } from "../models";
import { useDefaultModels } from "../use-default-models";

const [ACCOUNT, PROJECT] = listModels("text");

const TextModel = () => useDefaultModels().text.model;

it("runs an open project on its own model over the account's", () => {
	const project = ProjectDataSchema.parse({ models: { text: PROJECT } });
	const account = AccountSchema.parse({
		id: "ada",
		email: "ada@example.com",
		user_metadata: { models: { text: ACCOUNT } },
	});

	expect(
		renderToStaticMarkup(
			<ProjectStoreProvider store={createProjectStore(project)}>
				<AccountStoreProvider account={{ ...account, providerKeys: [] }}>
					<TextModel />
				</AccountStoreProvider>
			</ProjectStoreProvider>,
		),
	).toBe(PROJECT.model);
});
