// @vitest-environment happy-dom

import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { TooltipProvider } from "@/components/ui/tooltip";
import { asset } from "@/lib/canvas/__tests__/_assets";
import { scene } from "@/lib/canvas/__tests__/_fixtures";
import { requireElement } from "@/lib/canvas/editor-ops";
import { flatAttributes } from "@/lib/canvas/element-attributes";
import { mockGatewaySequence } from "@/lib/connectors/__tests__/_gateway-mock";
import { DEFAULT_TTS_MODEL } from "@/lib/connectors/tts/models";
import type { VoiceInfo, VoiceSearchParams } from "@/lib/connectors/types";
import { GenerationQueueProvider } from "@/lib/generation/generation-queue-provider";
import { LiveGraphProvider } from "@/lib/generation/live-graph-provider";
import { EmptyProject } from "@/lib/project/__tests__/_empty-project";
import { ProjectStoreProvider } from "@/lib/project/project-store-provider";
import { createProjectStore } from "@/lib/project/store";
import { account } from "@/lib/user/__tests__/_account";
import { AccountStoreProvider } from "@/lib/user/account-store-provider";
import {
	click,
	mountOnCanvas,
	noHistory,
} from "@/app/components/canvas/__tests__/_mount";
import { VoiceEditor } from "../voice-editor";
import { VoicePicker, VoiceRow } from "../voice-picker";

const toastError = vi.hoisted(() => vi.fn());
vi.mock("@/lib/toast-error", () => ({ toastError }));

const VOICE: VoiceInfo = {
	id: "v1",
	name: "Aria",
	language: "en",
	description: "Warm narrator",
	previewUrl: "https://vendor/aria.mp3",
};

const container = document.body.appendChild(document.createElement("div"));
let root: Root;
const onSelect = vi.fn();
const loadPreview = vi.fn(async () => "blob:preview");

beforeEach(() => {
	root = createRoot(container);
});

afterEach(() => {
	act(() => root.unmount());
});

const render = (voice: VoiceInfo = VOICE) =>
	act(() =>
		root.render(
			<TooltipProvider>
				<VoiceRow
					voice={voice}
					selected={false}
					onSelect={onSelect}
					loadPreview={loadPreview}
				/>
			</TooltipProvider>,
		),
	);

const button = (selector: string) => {
	const found = container.querySelector<HTMLButtonElement>(selector);
	if (!found) throw new Error(`no ${selector}`);
	return found;
};
const selectButton = () => button("button[aria-pressed]");
const previewButton = () =>
	button('[role="group"] > button:not([aria-pressed])');

describe("VoiceRow", () => {
	it("offers no preview for a voice the vendor has none of", () => {
		render({ ...VOICE, previewUrl: undefined });

		expect(
			container.querySelector('[role="group"] > button:not([aria-pressed])'),
		).toBeNull();
	});

	it("previews a voice without selecting it", async () => {
		render();

		await act(async () => previewButton().click());

		expect(previewButton().getAttribute("aria-label")).toBe("Pause");
		expect(selectButton().contains(previewButton())).toBe(false);
		expect(loadPreview).toHaveBeenCalledOnce();
		expect(onSelect).not.toHaveBeenCalled();
	});

	it("toasts the cause when the preview cannot load", async () => {
		const failure = new Error("Cartesia 503: overloaded");
		loadPreview.mockRejectedValueOnce(failure);
		render();

		await act(async () => previewButton().click());

		expect(toastError).toHaveBeenCalledWith(
			failure,
			"Couldn't load the preview",
		);
		expect(previewButton().getAttribute("aria-disabled")).not.toBe("true");
	});

	it("ignores a second press while the preview loads", async () => {
		const request = Promise.withResolvers<string>();
		loadPreview.mockReturnValueOnce(request.promise);
		render();

		act(() => previewButton().click());
		act(() => previewButton().click());

		expect(previewButton().getAttribute("aria-disabled")).toBe("true");
		expect(loadPreview).toHaveBeenCalledOnce();

		await act(async () => request.resolve("blob:preview"));
		expect(previewButton().getAttribute("aria-label")).toBe("Pause");
	});

	it("toasts a preview the browser refuses to play", async () => {
		const refusal = new DOMException("Not allowed", "NotAllowedError");
		vi.spyOn(HTMLMediaElement.prototype, "play").mockRejectedValueOnce(refusal);
		render();

		await act(async () => previewButton().click());

		expect(toastError).toHaveBeenCalledWith(refusal, "Could not play audio");
	});

	it("stops and says so when the preview fails mid-play", async () => {
		render();
		await act(async () => previewButton().click());
		expect(previewButton().getAttribute("aria-label")).toBe("Pause");

		const audio = container.querySelector("audio");
		act(() => audio?.dispatchEvent(new Event("error")));

		expect(audio?.paused).toBe(true);
		expect(previewButton().getAttribute("aria-label")).toBe("Play");
		expect(toastError).toHaveBeenCalledWith(
			"the file stopped loading",
			"Could not play audio",
		);
	});
});

describe("VoicePicker", () => {
	const answers = new Map<string | null, (voices: VoiceInfo[]) => void>();

	beforeEach(() => {
		vi.useFakeTimers();
		answers.clear();
		vi.stubGlobal(
			"fetch",
			(url: string) =>
				new Promise<Response>((resolve) => {
					const { searchParams } = new URL(url, "http://localhost");
					answers.set(searchParams.get("gender"), (voices) =>
						resolve(Response.json({ voices })),
					);
				}),
		);
	});

	const search = async (
		filters: VoiceSearchParams,
		selectedVoiceId?: string,
	) => {
		act(() =>
			root.render(
				<TooltipProvider>
					<EmptyProject>
						<VoicePicker
							filters={filters}
							model={DEFAULT_TTS_MODEL}
							selectedVoiceId={selectedVoiceId}
							onSelect={onSelect}
							onModelChange={vi.fn()}
						/>
					</EmptyProject>
				</TooltipProvider>,
			),
		);
		await act(() => vi.advanceTimersByTimeAsync(1000));
	};

	const answer = (gender: string, voices: VoiceInfo[]) =>
		act(async () => {
			answers.get(gender)?.(voices);
			await vi.advanceTimersByTimeAsync(0);
		});

	it("lists the voices of the latest filters, even when an earlier search answers last", async () => {
		await search({ gender: "masculine" });
		await search({ gender: "feminine" });

		await answer("feminine", [{ ...VOICE, name: "Aria" }]);
		await answer("masculine", [{ ...VOICE, name: "Rex" }]);

		expect(container.textContent).toContain("Aria");
		expect(container.textContent).not.toContain("Rex");
	});

	it("marks only the voice the character speaks with among those found", async () => {
		await search({ gender: "feminine" }, "v2");

		await answer("feminine", [VOICE, { ...VOICE, id: "v2", name: "Bram" }]);

		const pressed = (name: string) =>
			button(`[aria-label="${name}"] button`).getAttribute("aria-pressed");
		expect(pressed("Aria")).toBe("false");
		expect(pressed("Bram")).toBe("true");
	});

	it("previews the voice whose button was pressed", async () => {
		const fetch = mockGatewaySequence([
			{ payload: { voices: [VOICE, { ...VOICE, id: "v2", name: "Bram" }] } },
			{ payload: { preview: { url: "https://vendor/bram.mp3" } } },
		]);
		await search({});

		await click('[aria-label="Bram"] button[aria-label="Play"]');

		expect(fetch.mock.lastCall?.[0]).toContain("voiceId=v2");
	});

	it("says why the voices could not be found", async () => {
		vi.stubGlobal("fetch", async () =>
			Response.json({ error: "Cartesia is overloaded" }, { status: 503 }),
		);

		await search({});

		expect(container.querySelector('[role="alert"]')?.textContent).toContain(
			"Cartesia is overloaded",
		);
	});
});

describe("VoiceEditor", () => {
	let canvas: ReturnType<typeof mountOnCanvas>;
	beforeEach(() => void vi.useFakeTimers());
	afterEach(() => canvas.unmount());

	it("gives the character the voice picked from those found", async () => {
		mockGatewaySequence([
			{ payload: { voices: [VOICE, { ...VOICE, id: "v2", name: "Bram" }] } },
		]);
		const mia = asset("asset_voice", { name: "Mia" });
		canvas = mountOnCanvas([mia, scene([])]);
		canvas.render(
			<EmptyProject>
				<ProjectStoreProvider store={createProjectStore()}>
					<AccountStoreProvider account={account}>
						<GenerationQueueProvider initialState={{}} storage={noHistory}>
							<LiveGraphProvider>
								<TooltipProvider>
									<VoiceEditor element={mia} />
								</TooltipProvider>
							</LiveGraphProvider>
						</GenerationQueueProvider>
					</AccountStoreProvider>
				</ProjectStoreProvider>
			</EmptyProject>,
		);
		await act(() => vi.runAllTimersAsync());

		await click('[aria-label="Bram"] button[aria-pressed]');

		const [voice] = requireElement(canvas.editor, mia.id);
		expect(flatAttributes(voice).pickedVoiceId).toBe("v2");
	});
});
