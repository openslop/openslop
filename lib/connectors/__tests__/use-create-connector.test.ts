import { describe, expect, it, vi } from "vitest";
import { DEFAULT_MODELS } from "../models";
import { useCreateConnector } from "../use-create-connector";
import { mockGatewaySuccess } from "./_gateway-mock";

vi.mock("react", () => ({ useCallback: <T>(fn: T) => fn }));
vi.mock("@/lib/project/project-provider", () => ({
	useProjectId: () => "project-1",
}));

describe("useCreateConnector", () => {
	it("books what its connectors generate to the open project", async () => {
		const fetch = mockGatewaySuccess({
			id: "a",
			type: "image",
			provider: "openslop",
			result: { image: "output.png" },
		});

		await useCreateConnector()("image", DEFAULT_MODELS.image).generate({
			prompt: "a cat",
		});

		const [, submission] = fetch.mock.calls[0] ?? [];
		expect(JSON.parse(String(submission?.body))).toMatchObject({
			projectId: "project-1",
		});
	});
});
