// @vitest-environment happy-dom

import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { HOSTED_PROVIDER } from "@/lib/connectors/provider-catalog";
import type { ModelRef } from "@/lib/connectors/types";
import { ProjectStoreProvider } from "@/lib/project/project-store-provider";
import {
	createProjectStore,
	ProjectDataSchema,
	type ProjectStore,
} from "@/lib/project/store";
import { TEMPLATES } from "@/lib/templates/templates";
import { AccountStoreProvider } from "@/lib/user/account-store-provider";
import { account, providerKey } from "@/lib/user/__tests__/_account";
import { click } from "../canvas/__tests__/_mount";
import {
	EditorPanelProvider,
	useEditorPanel,
} from "@/app/components/canvas/panel/editor-panel-context";
import ComposerHero from "../composer-hero";

const state = vi.hoisted(() => {
	const textModel: ModelRef = { provider: "anthropic", model: "" };
	return {
		send: vi.fn(),
		openWorkspace: vi.fn(),
		applyTemplate: vi.fn(),
		balanceUsd: "0",
		textModel,
	};
});

vi.mock("@/lib/supabase/client", () => ({
	createClient: () => ({
		rpc: async () => ({ data: state.balanceUsd, error: null }),
	}),
}));
vi.mock("@/lib/connectors/use-default-models", () => ({
	useDefaultModels: () => ({ text: state.textModel }),
}));
vi.mock("../sloppy/sloppy-provider", () => ({
	useSloppy: () => ({ send: state.send }),
}));
vi.mock("../canvas/workspace-context", () => ({
	useOpenWorkspace: () => state.openWorkspace,
}));
vi.mock("next/link", () => import("./_link"));
vi.mock("next/navigation", () => ({ useRouter: () => ({}) }));
vi.mock("@/lib/generation/generation-queue-provider", () => ({
	useGenerationQueue: () => ({ isBusy: () => true }),
}));
vi.mock("@/lib/templates/use-template", () => ({
	useTemplate: () => ({ applyTemplate: state.applyTemplate }),
}));
vi.mock("@/lib/project/project-provider", () => ({
	useProjectId: () => "project-1",
}));
vi.mock("../copilot/composer-copilot", () => ({
	default: ({ onSubmit }: { onSubmit: (message: string) => void }) => (
		<button
			type="button"
			aria-label="Submit"
			onClick={() => onSubmit("a cat learns to surf")}
		/>
	),
}));

const container = document.body.appendChild(document.createElement("div"));
let root: Root;
let store: ProjectStore;
type ActivePanel = ReturnType<typeof useEditorPanel>["active"];
let activePanel: ActivePanel;

function PanelReader({ onRead }: { onRead: (active: ActivePanel) => void }) {
	onRead(useEditorPanel().active);
	return null;
}

beforeEach(() => {
	store = createProjectStore(
		ProjectDataSchema.parse({ brief: "a cat learns to surf" }),
	);
	root = createRoot(container);
});

afterEach(() => act(() => root.unmount()));

const BYOK_MODEL: ModelRef = {
	provider: "anthropic",
	model: "Claude Opus 5.5",
};

function renderWith(
	textModel: ModelRef,
	balanceUsd: string,
	providerKeys = [providerKey(HOSTED_PROVIDER), providerKey("anthropic")],
) {
	state.textModel = textModel;
	state.balanceUsd = balanceUsd;
	act(() =>
		root.render(
			<AccountStoreProvider account={{ ...account, providerKeys }}>
				<ProjectStoreProvider store={store}>
					<EditorPanelProvider>
						<ComposerHero />
						<PanelReader onRead={(active) => (activePanel = active)} />
					</EditorPanelProvider>
				</ProjectStoreProvider>
			</AccountStoreProvider>,
		),
	);
}

const submitButton = () =>
	document.body.querySelector<HTMLButtonElement>('button[aria-label="Submit"]');

const skipButton = () =>
	Array.from(document.body.querySelectorAll("button")).find(
		({ textContent }) => textContent === "Skip to a blank canvas",
	);

const templateCard = (title: string) =>
	Array.from(document.body.querySelectorAll("button")).find(({ textContent }) =>
		textContent?.startsWith(title),
	);

const addFundsDialog = () => document.body.querySelector('[role="dialog"]');

describe("ComposerHero", () => {
	it("asks before going back to My Slop while media generates", async () => {
		renderWith(BYOK_MODEL, "0");

		await click('a[href="/"]');

		expect(document.querySelector("[role=alertdialog]")).not.toBeNull();
	});

	it("starts Sloppy on a model the user brings a key for, with no OpenSlop funds", async () => {
		renderWith(BYOK_MODEL, "0");

		await act(async () => submitButton()?.click());

		expect(state.send).toHaveBeenCalledExactlyOnceWith("a cat learns to surf");
		expect(store.getState().brief).toBe("");
		expect(addFundsDialog()).toBeNull();
	});

	it("asks for the key and keeps the brief instead of starting Sloppy on a model with none", async () => {
		renderWith(BYOK_MODEL, "0", [providerKey(HOSTED_PROVIDER)]);

		await act(async () => submitButton()?.click());

		expect(state.send).not.toHaveBeenCalled();
		expect(state.openWorkspace).not.toHaveBeenCalled();
		expect(store.getState().brief).toBe("a cat learns to surf");
		expect(window.location.search).toBe("?settings=models&provider=anthropic");
	});

	it("offers to add funds and keeps the brief instead of starting Sloppy on an OpenSlop model it cannot pay for", async () => {
		renderWith({ provider: HOSTED_PROVIDER, model: "Claude Opus 5.5" }, "0");

		await act(async () => submitButton()?.click());

		expect(state.send).not.toHaveBeenCalled();
		expect(activePanel).toBeNull();
		expect(store.getState().brief).toBe("a cat learns to surf");
		expect(addFundsDialog()).not.toBeNull();
	});

	it("starts Sloppy on an OpenSlop model while any funds are left", async () => {
		renderWith({ provider: HOSTED_PROVIDER, model: "Claude Opus 5.5" }, "0.5");

		await act(async () => submitButton()?.click());

		expect(state.send).toHaveBeenCalledExactlyOnceWith("a cat learns to surf");
		expect(addFundsDialog()).toBeNull();
	});

	it("starts Sloppy after the user closes Add funds and picks a model they hold a key for", async () => {
		renderWith({ provider: HOSTED_PROVIDER, model: "Claude Opus 5.5" }, "0");
		await act(async () => submitButton()?.click());
		await click('[role="dialog"] button[aria-label="Close"]');

		renderWith(BYOK_MODEL, "0");
		await act(async () => submitButton()?.click());

		expect(state.send).toHaveBeenCalledExactlyOnceWith("a cat learns to surf");
	});

	it("sets the project up from the template picked, with its example prompt as the brief", async () => {
		const [, template] = TEMPLATES;
		renderWith(BYOK_MODEL, "0");

		await act(async () => templateCard(template.showcase.title)?.click());

		expect(state.applyTemplate).toHaveBeenCalledExactlyOnceWith(template.id);
		expect(store.getState().brief).toBe(template.showcase.examplePrompt);
	});

	it("leaves the composer for the canvas Sloppy writes on", async () => {
		renderWith(BYOK_MODEL, "0");
		expect(activePanel).toBeNull();

		await act(async () => submitButton()?.click());

		expect(state.openWorkspace).toHaveBeenCalledOnce();
		expect(activePanel).toBe("sloppy");
	});

	it("skips to a blank canvas with the Sloppy panel open, without starting Sloppy", async () => {
		renderWith(BYOK_MODEL, "0");
		expect(activePanel).toBeNull();

		await act(async () => skipButton()?.click());

		expect(state.openWorkspace).toHaveBeenCalledOnce();
		expect(activePanel).toBe("sloppy");
		expect(state.send).not.toHaveBeenCalled();
	});

	it("starts Sloppy once for a brief submitted twice while the balance is read", async () => {
		renderWith(BYOK_MODEL, "0");

		await act(async () => {
			submitButton()?.click();
			submitButton()?.click();
		});

		expect(state.send).toHaveBeenCalledOnce();
	});
});
