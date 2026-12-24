import { describe, expect, it, vi } from "vitest";
import { cartesiaSonic } from "@/lib/agent/skills/cartesia-sonic";
import { seedance } from "@/lib/agent/skills/seedance";
import type { ElementState } from "@/lib/agent/element-state";
import type { AgentToolContext } from "../context";
import { executeToolCall, presentToolCall, SLOPPY_TOOLS } from "../registry";
import { BLOB_BASE_URL } from "@/lib/blob";
import { ProjectDataSchema } from "@/lib/project/store";
import type { DeepPartial, ScriptSettings } from "@/lib/project/types";
import type { VideoSettings } from "@/lib/project/video-settings";
import { CaptionStyleSchema } from "@/lib/captions/caption-style";
import { listModels as catalogModels } from "@/lib/connectors/models";
import type { Provider } from "@/lib/connectors/types";
import type { RefineOp } from "@/lib/script/refine/types";
import { toCaption } from "@/lib/captions/word-captions";

const RUNWARE_SKILL = "- Runware's quirk.";

vi.mock("@/lib/agent/skills/provider-skills", async (importOriginal) => {
	const original =
		await importOriginal<typeof import("@/lib/agent/skills/provider-skills")>();
	return {
		...original,
		providerSkillOf: (provider: Provider) =>
			original.providerSkillOf(provider, [
				{ providers: ["runware"], content: RUNWARE_SKILL },
			]),
	};
});

const recordScriptSettings = (patches: Partial<ScriptSettings>[]) => ({
	updateScriptSettings: (patch: Partial<ScriptSettings>) =>
		void patches.push(patch),
});

const recordVideoSettings = (patches: DeepPartial<VideoSettings>[]) => ({
	updateVideoSettings: (patch: DeepPartial<VideoSettings>) =>
		void patches.push(patch),
});

const project = (
	over: { title?: string; scriptSettings?: Partial<ScriptSettings> } = {},
) =>
	ProjectDataSchema.parse({
		title: "Moon Cat",
		scriptSettings: { length: "3-5m" },
		videoSettings: { aspectRatio: "9:16" },
		...over,
	});

const context = (over: Partial<AgentToolContext> = {}): AgentToolContext => ({
	readScript: () => "<speech>hi</speech>",
	markScriptRead: () => {},
	isScriptReadCurrent: () => true,
	estimateSpeechLengths: () => [],
	estimateVisualSpans: () => [],
	estimateRuntime: () => 0,
	elementResult: async () => undefined,
	elementStates: () => [],
	generate: () => ({ queued: [], skipped: [] }),
	generationSettled: async () => [],
	readProject: () => project(),
	modelDefaults: () => ({}),
	editScript: () => ({ applied: 0, failures: [], inserted: [] }),
	setTitle: () => {},
	updateVideoSettings: () => {},
	updateScriptSettings: () => {},
	updateModels: () => {},
	isConnected: () => true,
	generateCaptions: () => ({ queued: [], skipped: [] }),
	captionMedia: async () => {},
	setElementResult: async () => {},
	viewMedia: async () => ({ durationSec: 0, images: [], words: [] }),
	...over,
});

describe("executeToolCall", () => {
	it("names the clips generate_captions queued and every one it skipped, with why", async () => {
		const generateCaptions = vi.fn(() => ({
			queued: ["n1", "v2"],
			skipped: [{ id: "n3", reason: "isn't generated yet" }],
		}));

		const outcome = await executeToolCall(
			{ toolName: "generate_captions", input: { ids: ["n1", "v2", "n3"] } },
			context({ generateCaptions }),
		);

		expect(generateCaptions).toHaveBeenCalledWith(["n1", "v2", "n3"]);
		expect(outcome).toEqual({
			ok: true,
			output: "Captioning n1, v2.\nSkipped n3: it isn't generated yet.",
		});
	});

	it("captions library files that have no captions yet", async () => {
		const url = `${BLOB_BASE_URL}/assets/upload/user/song.mp3`;
		const song = { name: "song", kind: "audio" as const, url };
		const done = {
			name: "done",
			kind: "audio" as const,
			url: `${BLOB_BASE_URL}/assets/upload/user/done.mp3`,
			captions: [toCaption("hi", 0, 1)],
		};
		const captionMedia = vi.fn(async () => {});

		const outcome = await executeToolCall(
			{ toolName: "caption_media", input: { urls: [url, done.url] } },
			context({
				readProject: () => ProjectDataSchema.parse({ media: [song, done] }),
				captionMedia,
			}),
		);

		expect(captionMedia).toHaveBeenCalledOnce();
		expect(captionMedia).toHaveBeenCalledWith(song);
		expect(outcome.ok).toBe(true);
	});

	it("lists media files without their timed words", async () => {
		const url = `${BLOB_BASE_URL}/assets/upload/user/song.mp3`;
		const media = ProjectDataSchema.parse({
			media: [
				{ name: "song", kind: "audio", url, captions: [toCaption("hi", 0, 1)] },
			],
		});

		const outcome = await executeToolCall(
			{ toolName: "read_media", input: {} },
			context({ readProject: () => media }),
		);

		expect(outcome).toEqual({
			ok: true,
			output: [{ name: "song", kind: "audio", url }],
		});
	});

	it("hands back the script", async () => {
		const outcome = await executeToolCall(
			{ toolName: "read_script", input: {} },
			context(),
		);

		expect(outcome.ok && outcome.output).toContain("<speech>hi</speech>");
	});

	it("says the canvas is empty rather than handing back nothing", async () => {
		const outcome = await executeToolCall(
			{ toolName: "read_script", input: {} },
			context({ readScript: () => "  " }),
		);

		expect(outcome).toEqual({ ok: true, output: "The canvas is empty." });
	});

	it("says no element generates media rather than handing back nothing", async () => {
		const outcome = await executeToolCall(
			{ toolName: "read_generation", input: {} },
			context(),
		);

		expect(outcome).toEqual({
			ok: true,
			output: "YOLO mode is off.\nNo element on the canvas generates media.",
		});
	});

	it("names what generate started and what it skipped", async () => {
		const generate = vi.fn(() => ({
			queued: ["n1", "v2"],
			skipped: [{ id: "n3", reason: "has no prompt" }],
		}));

		const outcome = await executeToolCall(
			{ toolName: "generate", input: { ids: ["n1", "v2", "n3"] } },
			context({ generate }),
		);

		expect(generate).toHaveBeenCalledWith(["n1", "v2", "n3"]);
		expect(outcome).toEqual({
			ok: true,
			output: "Generating n1, v2.\nSkipped n3: it has no prompt.",
		});
	});

	it("offers waiting to an agent over MCP, never to Sloppy", () => {
		expect(SLOPPY_TOOLS).not.toHaveProperty("wait_for_generation");
	});

	it("waits for a generation to settle", async () => {
		const settled = Promise.withResolvers<void>();
		const elementStates = vi.fn((_ids?: string[]): ElementState[] => [
			{ id: "n1", state: "generated" },
		]);
		const waiting = executeToolCall(
			{ toolName: "wait_for_generation", input: { ids: ["n1"] } },
			context({ generationSettled: () => settled.promise, elementStates }),
		);
		await Promise.resolve();
		expect(elementStates).not.toHaveBeenCalled();

		settled.resolve();

		expect(await waiting).toEqual({ ok: true, output: "- n1: generated" });
		expect(elementStates).toHaveBeenCalledWith(["n1"]);
	});

	it("names what it cannot wait for rather than answering with nothing", async () => {
		const outcome = await executeToolCall(
			{ toolName: "wait_for_generation", input: { ids: ["n1", "ghost"] } },
			context({ elementStates: () => [{ id: "n1", state: "generated" }] }),
		);

		expect(outcome).toEqual({
			ok: true,
			output: "- n1: generated\n- ghost: not on the canvas, or never generates",
		});
	});

	it("answers a wait before the agent's call times out, with what is still going", async () => {
		vi.useFakeTimers();
		try {
			const waiting = executeToolCall(
				{ toolName: "wait_for_generation", input: { ids: ["n1"] } },
				context({
					generationSettled: () => new Promise(() => {}),
					elementStates: () => [{ id: "n1", state: "generating" }],
				}),
			);
			await vi.advanceTimersByTimeAsync(59_000);

			expect(await waiting).toEqual({ ok: true, output: "- n1: generating" });
		} finally {
			vi.useRealTimers();
		}
	});

	it("reports where each element's generation stands", async () => {
		const outcome = await executeToolCall(
			{ toolName: "read_generation", input: {} },
			context({
				readProject: () => ProjectDataSchema.parse({ yoloMode: true }),
				elementStates: () => [
					{ id: "n1", state: "generated" },
					{
						id: "img1",
						state: "stale",
						detail: "The prompt changed — regenerate to update",
					},
					{ id: "ai1", state: "failed", detail: "Provider returned 503" },
					{ id: "vid1", state: "ungenerated" },
				],
			}),
		);

		expect(outcome.ok && outcome.output).toBe(
			[
				"YOLO mode is on.",
				"- n1: generated",
				"- img1: stale (The prompt changed — regenerate to update)",
				"- ai1: failed (Provider returned 503)",
				"- vid1: ungenerated",
			].join("\n"),
		);
	});

	it("reports what an edit could not apply, so the model can fix the call", async () => {
		const outcome = await executeToolCall(
			{ toolName: "edit_script", input: { ops: [{ op: "remove", id: "n1" }] } },
			context({
				editScript: () => ({
					applied: 0,
					failures: ["no element n1"],
					inserted: [],
				}),
			}),
		);

		expect(outcome).toMatchObject({ ok: true });
		expect(outcome.ok && outcome.output).toContain("no element n1");
	});

	it("reports a throwing tool rather than losing the turn to it", async () => {
		const outcome = await executeToolCall(
			{ toolName: "set_title", input: { title: "Moon Cat" } },
			context({
				setTitle: vi.fn(() => {
					throw new Error("the store refused it");
				}),
			}),
		);

		expect(outcome).toEqual({ ok: false, errorText: "the store refused it" });
	});

	it("reports a call it cannot read rather than running the wrong tool", async () => {
		const outcome = await executeToolCall(
			{ toolName: "edit_script", input: { brief: "not ops" } },
			context(),
		);

		expect(outcome.ok).toBe(false);
	});

	it("set_title writes the title", async () => {
		const titles: string[] = [];
		const outcome = await executeToolCall(
			{ toolName: "set_title", input: { title: "Moon Cat" } },
			context({ setTitle: (title) => void titles.push(title) }),
		);

		expect(titles).toEqual(["Moon Cat"]);
		expect(outcome.ok).toBe(true);
	});

	it("refuses a call that names no title, rather than writing nothing", async () => {
		const titles: string[] = [];
		const outcome = await executeToolCall(
			{ toolName: "set_title", input: {} },
			context({ setTitle: (title) => void titles.push(title) }),
		);

		expect(titles).toEqual([]);
		expect(outcome.ok).toBe(false);
	});

	it("view_media shows each library file under its name", async () => {
		const cat = {
			name: "cat",
			kind: "image",
			url: "https://blob/cat.png",
		} as const;
		const dog = { ...cat, name: "dog", url: "https://blob/dog.png" };
		const viewMedia = vi.fn(async ({ url }: { url: string }) => ({
			durationSec: 0,
			images: [{ url }],
			words: [],
		}));
		const outcome = await executeToolCall(
			{ toolName: "view_media", input: { urls: [cat.url, dog.url] } },
			context({
				readProject: () => ({ ...project(), media: [cat, dog] }),
				viewMedia,
			}),
		);

		expect(viewMedia).toHaveBeenCalledWith(cat);
		expect(viewMedia).toHaveBeenCalledWith(dog);
		expect(outcome).toEqual({
			ok: true,
			output: [
				{
					name: "cat",
					durationSec: 0,
					images: [{ url: cat.url }],
					words: [],
				},
				{
					name: "dog",
					durationSec: 0,
					images: [{ url: dog.url }],
					words: [],
				},
			],
		});
	});

	it("set_element_result skips an element that can't take the file and sets the rest", async () => {
		const url = `${BLOB_BASE_URL}/assets/upload/user/song.mp3`;
		const setElementResult = vi.fn((id: string) => {
			if (id === "n1")
				throw new Error("n1 is a speech element and can't take a file.");
			return Promise.resolve();
		});
		const outcome = await executeToolCall(
			{
				toolName: "set_element_result",
				input: {
					results: [
						{ id: "n1", url },
						{ id: "m1", url },
					],
				},
			},
			context({ setElementResult }),
		);

		expect(setElementResult).toHaveBeenNthCalledWith(2, "m1", url);
		expect(outcome.ok && outcome.output).toBe(
			[
				"Skipped n1: n1 is a speech element and can't take a file.",
				"Set m1.",
			].join("\n"),
		);
	});

	it("set_element_result refuses a URL outside our store", async () => {
		const setElementResult = vi.fn(async () => {});
		const outcome = await executeToolCall(
			{
				toolName: "set_element_result",
				input: { results: [{ id: "m1", url: "https://example.com/song.mp3" }] },
			},
			context({ setElementResult }),
		);

		expect(setElementResult).not.toHaveBeenCalled();
		expect(outcome.ok).toBe(false);
		expect(!outcome.ok && outcome.errorText).toContain(
			"Each URL must be a file in our store",
		);
	});

	it("update_script_settings stores only the settings it was given", async () => {
		const settings: Partial<ScriptSettings>[] = [];
		const outcome = await executeToolCall(
			{
				toolName: "update_script_settings",
				input: { language: "es", length: "5-10m" },
			},
			context(recordScriptSettings(settings)),
		);

		expect(settings).toStrictEqual([{ language: "es", length: "5-10m" }]);
		expect(outcome.ok && outcome.output).toBe(
			"Stored language es and length 5-10m.",
		);
	});

	it("lets Sloppy choose the audiobook format", async () => {
		const settings: Partial<ScriptSettings>[] = [];
		const outcome = await executeToolCall(
			{
				toolName: "update_script_settings",
				input: { format: "audiobook" },
			},
			context(recordScriptSettings(settings)),
		);

		expect(settings).toStrictEqual([{ format: "audiobook" }]);
		expect(outcome.ok).toBe(true);
	});

	it.each([
		[
			"the aspect ratio and transition it was given",
			{ aspectRatio: "9:16", transitionType: "fade" },
		],
		[
			"only the caption field it was given, so the rest of the style stands",
			{ captionStyle: { fontSize: 120 } },
		],
		["captions off without disturbing their style", { captions: false }],
		["the film effects", { filmGrain: true, rgbSplit: false }],
	])("update_video_settings writes %s", async (_, input) => {
		const patches: DeepPartial<VideoSettings>[] = [];
		await executeToolCall(
			{ toolName: "update_video_settings", input },
			context(recordVideoSettings(patches)),
		);

		expect(patches).toEqual([input]);
	});

	it("applies a caption preset whole, with a caption style on top", async () => {
		const patches: DeepPartial<VideoSettings>[] = [];
		const outcome = await executeToolCall(
			{
				toolName: "update_video_settings",
				input: {
					captionPreset: "karaoke",
					captionStyle: { alignY: "top", activeWord: { fill: "#ffe14d" } },
				},
			},
			context(recordVideoSettings(patches)),
		);

		const style = patches[0]?.captionStyle;
		expect(style).toMatchObject({
			font: "Bangers",
			alignY: "top",
			activeWord: { fill: "#ffe14d", bold: false },
		});
		expect(CaptionStyleSchema.safeParse(style).success).toBe(true);
		expect(outcome.ok && outcome.output).toContain("Karaoke caption preset");
	});

	it("rejects a caption size the panel could not set either", async () => {
		const outcome = await executeToolCall(
			{
				toolName: "update_video_settings",
				input: { captionStyle: { fontSize: 400 } },
			},
			context(),
		);

		expect(outcome.ok).toBe(false);
		expect(!outcome.ok && outcome.errorText).toContain("update_video_settings");
	});

	it.each(["update_script_settings", "update_video_settings"])(
		"%s rejects a call that changes nothing",
		async (toolName) => {
			const outcome = await executeToolCall({ toolName, input: {} }, context());

			expect(outcome.ok).toBe(false);
		},
	);

	it("reports the estimated runtime against the project's target length", async () => {
		const outcome = await executeToolCall(
			{ toolName: "estimate_total_length", input: {} },
			context({
				estimateSpeechLengths: () => [{ id: "s1", words: 700, seconds: 233 }],
				estimateRuntime: () => 240,
			}),
		);

		// The fixture project targets 3-5m: 180s to 300s.
		expect(outcome.ok && outcome.output).toContain("240.0s of video");
		expect(outcome.ok && outcome.output).toContain("700 spoken words");
		expect(outcome.ok && outcome.output).toContain("within the target range");
	});

	it("says how far off the estimated runtime is, so the model knows how much to cut or add", async () => {
		const over = await executeToolCall(
			{ toolName: "estimate_total_length", input: {} },
			context({ estimateRuntime: () => 400 }),
		);
		expect(over.ok && over.output).toContain("over by 100.0s");

		const under = await executeToolCall(
			{ toolName: "estimate_total_length", input: {} },
			context({ estimateRuntime: () => 100 }),
		);
		expect(under.ok && under.output).toContain("under by 80.0s");
	});

	it("estimates without a verdict when the length is auto", async () => {
		const outcome = await executeToolCall(
			{ toolName: "estimate_total_length", input: {} },
			context({
				estimateSpeechLengths: () => [{ id: "s1", words: 1000, seconds: 333 }],
				estimateRuntime: () => 600,
				readProject: () => project({ scriptSettings: { length: "auto" } }),
			}),
		);

		expect(outcome.ok && outcome.output).toContain("1000 spoken words");
		expect(outcome.ok && outcome.output).not.toContain("over by");
	});

	it("estimates how long each line of speech runs", async () => {
		const outcome = await executeToolCall(
			{ toolName: "estimate_speech_lengths", input: {} },
			context({
				estimateSpeechLengths: () => [
					{ id: "s1", words: 90, seconds: 30 },
					{ id: "s2", words: 6, seconds: 2 },
				],
			}),
		);

		expect(outcome.ok && outcome.output).toBe(
			"speech s1: 90 words, about 30.0s\nspeech s2: 6 words, about 2.0s",
		);
	});

	it("fits each video element to the speech under it", async () => {
		const ops: RefineOp[][] = [];
		const outcome = await executeToolCall(
			{ toolName: "fit_durations", input: {} },
			context({
				estimateVisualSpans: () => [
					{
						id: "ai1",
						type: "video",
						sceneNumber: 1,
						words: 12,
						duration: { sec: 10, maxSec: 15 },
					},
					{
						id: "img1",
						type: "image",
						sceneNumber: 1,
						words: 90,
					},
				],
				editScript: (applied) => {
					ops.push(applied);
					return { applied: applied.length, failures: [], inserted: [] };
				},
			}),
		);

		expect(ops).toEqual([[{ op: "set", id: "ai1", attrs: { duration: "5" } }]]);
		expect(outcome.ok && outcome.output).toContain(
			"Scene 1 video ai1: 10s to 5s, for about 5.0s of estimated speech and leeway.",
		);
		expect(outcome.ok && outcome.output).toContain("Fitted 1 of 1.");
		expect(outcome.ok && outcome.output).toContain(
			"1 image or video left alone.",
		);
	});

	it("names a video element whose speech outruns the longest option instead of hiding the clamp", async () => {
		const outcome = await executeToolCall(
			{ toolName: "fit_durations", input: { element_ids: ["vid1"] } },
			context({
				estimateVisualSpans: () => [
					{
						id: "ai1",
						type: "video",
						sceneNumber: 1,
						words: 12,
						duration: { sec: 10, maxSec: 15 },
					},
					{
						id: "vid1",
						type: "video",
						sceneNumber: 2,
						words: 180,
						duration: { sec: 15, maxSec: 15 },
					},
				],
			}),
		);

		expect(outcome.ok && outcome.output).toContain("Scene 2 video vid1 needs");
		expect(outcome.ok && outcome.output).toContain("split the speech");
		expect(outcome.ok && outcome.output).not.toContain("ai1");
		expect(outcome.ok && outcome.output).not.toContain("already cover");
	});

	it("leaves durations alone when every video element already covers its speech", async () => {
		const outcome = await executeToolCall(
			{ toolName: "fit_durations", input: { element_ids: ["vid1"] } },
			context({
				estimateVisualSpans: () => [
					{
						id: "vid1",
						type: "video",
						sceneNumber: 1,
						words: 12,
						duration: { sec: 5, maxSec: 15 },
					},
				],
			}),
		);

		expect(outcome.ok && outcome.output).toContain("nothing to change");
	});

	it("names element_ids that match no visual instead of reporting a clean pass", async () => {
		const outcome = await executeToolCall(
			{ toolName: "fit_durations", input: { element_ids: ["vid1", "nope"] } },
			context({
				estimateVisualSpans: () => [
					{
						id: "vid1",
						type: "video",
						sceneNumber: 1,
						words: 12,
						duration: { sec: 5, maxSec: 15 },
					},
				],
			}),
		);

		expect(outcome.ok && outcome.output).toContain(
			"Not a visual on the canvas: nope.",
		);
	});

	it("fits the whole canvas when element_ids is empty", async () => {
		const ops: RefineOp[][] = [];
		const outcome = await executeToolCall(
			{ toolName: "fit_durations", input: { element_ids: [] } },
			context({
				estimateVisualSpans: () => [
					{
						id: "ai1",
						type: "video",
						sceneNumber: 1,
						words: 12,
						duration: { sec: 10, maxSec: 15 },
					},
				],
				editScript: (applied) => {
					ops.push(applied);
					return { applied: applied.length, failures: [], inserted: [] };
				},
			}),
		);

		expect(ops).toEqual([[{ op: "set", id: "ai1", attrs: { duration: "5" } }]]);
		expect(outcome.ok && outcome.output).toContain("Fitted 1 of 1.");
	});

	it("says there is nothing to fit when only stills are in scope", async () => {
		const outcome = await executeToolCall(
			{ toolName: "fit_durations", input: {} },
			context({
				estimateVisualSpans: () => [
					{
						id: "img1",
						type: "image",
						sceneNumber: 1,
						words: 90,
					},
				],
			}),
		);

		expect(outcome.ok && outcome.output).toContain(
			"No video element to generate has speech under it in scope.",
		);
	});

	it("says the canvas has no speech rather than reporting an empty table", async () => {
		const outcome = await executeToolCall(
			{ toolName: "estimate_speech_lengths", input: {} },
			context(),
		);

		expect(outcome.ok && outcome.output).toBe("No speech on the canvas yet.");
	});

	it("hands over an element's result", async () => {
		const view = {
			durationSec: 0,
			images: [{ url: "https://example.com/a.jpg" }],
			words: [],
		};
		const outcome = await executeToolCall(
			{ toolName: "view_result", input: { id: "img-1" } },
			context({
				elementResult: async (id) =>
					id === "img-1" ? { ok: true, view } : undefined,
			}),
		);

		expect(outcome.ok && outcome.output).toEqual(view);
	});

	it("refuses with the reason an element has no result", async () => {
		const outcome = await executeToolCall(
			{ toolName: "view_result", input: { id: "img-1" } },
			context({
				elementResult: async () => ({
					ok: false,
					reason: "is still generating",
				}),
			}),
		);

		expect(!outcome.ok && outcome.errorText).toBe(
			"img-1 is still generating, so there is nothing to look at.",
		);
	});

	it("says an element id is not on the canvas rather than inventing a result", async () => {
		const outcome = await executeToolCall(
			{ toolName: "view_result", input: { id: "nope" } },
			context(),
		);

		expect(!outcome.ok && outcome.errorText).toContain("no element nope");
	});
});

describe("model tools", () => {
	const SEEDANCE = { provider: "openslop", model: "Seedance 2 Fast" } as const;
	const KLING = { provider: "openslop", model: "Kling 3 Omni" } as const;
	const run = (toolName: string, input: unknown, over = {}) =>
		executeToolCall({ toolName, input }, context(over));

	it("lists each type's connected models with what they do best", async () => {
		const outcome = await run(
			"list_models",
			{},
			{ isConnected: (provider: string) => provider === "openslop" },
		);
		const output = String(outcome.ok && outcome.output);

		expect(output).toContain("Videos (type video)\n");
		expect(output).toContain("- Seedance 2 Fast from openslop.");
		expect(output).not.toContain("from runware");
	});

	it("lists every connected model of a type", async () => {
		const outcome = await run("list_models", {});
		const output = String(outcome.ok && outcome.output);

		for (const { provider, model } of catalogModels("video"))
			expect(output).toContain(`- ${model} from ${provider}`);
	});

	it("reads the values a model allows for its own attributes", async () => {
		const outcome = await run("read_model_attributes", {
			type: "video",
			...KLING,
		});

		expect(outcome.ok && outcome.output).toMatch(
			/^- <video> with model="Kling 3 Omni": .*duration/,
		);
	});

	it.each([
		["openslop", "Seedance 2 Fast"],
		["runware", "Seedance 2.5"],
	] as const)(
		"hands back a model's skill with its values (%s, %s)",
		async (provider, model) => {
			const outcome = await run("read_model_attributes", {
				type: "video",
				provider,
				model,
			});

			expect(outcome.ok && outcome.output).toMatch(
				new RegExp(`^- <video> with model="${model}": .*duration`),
			);
			expect(outcome.ok && outcome.output).toContain(
				`\n\n# Skill for ${model}\n\n${seedance.content}`,
			);
		},
	);

	it("hands back the skill of a model with no attributes of its own", async () => {
		const outcome = await run("read_model_attributes", {
			type: "speech",
			provider: "openslop",
			model: "Sonic 3.6",
		});

		expect(outcome.ok && outcome.output).toBe(
			`This model has no attributes of its own.\n\n# Skill for Sonic 3.6\n\n${cartesiaSonic.content}`,
		);
	});

	it("hands back the provider's skill after the model's", async () => {
		const outcome = await run("read_model_attributes", {
			type: "video",
			provider: "runware",
			model: "Seedance 2.5",
		});

		expect(outcome.ok && outcome.output).toContain(
			`\n\n# Skill for Seedance 2.5\n\n${seedance.content}\n\n# Skill for provider runware\n\n${RUNWARE_SKILL}`,
		);
	});

	it("adds no provider skill on a provider without one", async () => {
		const outcome = await run("read_model_attributes", {
			type: "video",
			provider: "openslop",
			model: "Seedance 2 Fast",
		});

		expect(outcome.ok && outcome.output).toContain(
			`\n\n# Skill for Seedance 2 Fast\n\n${seedance.content}`,
		);
		expect(outcome.ok && outcome.output).not.toContain("# Skill for provider");
	});

	it("adds no skill section for a model without one", async () => {
		const outcome = await run("read_model_attributes", {
			type: "image",
			provider: "openslop",
			model: "Muse Image",
		});

		expect(outcome.ok && outcome.output).toMatch(
			/^- <image> with model="Muse Image": [^\n]*\.$/,
		);
	});

	it("refuses to read a model the type does not have", async () => {
		const outcome = await run("read_model_attributes", {
			type: "music",
			...KLING,
		});

		expect(!outcome.ok && outcome.errorText).toMatch(
			/Not a model of that type/,
		);
	});

	it("sets the default for the type list_models prints", async () => {
		const updates: unknown[] = [];
		const outcome = await run(
			"set_default_model",
			{ type: "speech", provider: "openslop", model: "Sonic 3.6" },
			{ updateModels: (models: unknown) => void updates.push(models) },
		);

		expect(outcome.ok).toBe(true);
		expect(updates).toEqual([
			{
				speech: { provider: "openslop", model: "Sonic 3.6" },
			},
		]);
	});

	it("refuses a default model the type does not have, writing nothing", async () => {
		const writes: unknown[] = [];
		const outcome = await run(
			"set_default_model",
			{ type: "video", provider: "openslop", model: "Slop Video v9" },
			{ updateModels: (models: unknown) => void writes.push(models) },
		);

		expect(outcome.ok || outcome.errorText).toMatch(/Not a model of that type/);
		expect(writes).toEqual([]);
	});

	it("refuses a default model whose provider isn't connected, writing nothing", async () => {
		const writes: unknown[] = [];
		const outcome = await run(
			"set_default_model",
			{ type: "speech", provider: "openslop", model: "Sonic 3.6" },
			{
				isConnected: () => false,
				updateModels: (models: unknown) => void writes.push(models),
			},
		);

		expect(outcome.ok || outcome.errorText).toMatch(/openslop isn't connected/);
		expect(writes).toEqual([]);
	});

	it.each([
		[
			"recommended",
			{},
			"Kling 3 Omni from openslop, OpenSlop's recommendation",
		],
		[
			"account",
			{ account: { video: SEEDANCE } },
			"Seedance 2 Fast from openslop, set on the user's account",
		],
		[
			"project",
			{ project: { video: SEEDANCE }, account: { video: KLING } },
			"Seedance 2 Fast from openslop, set on this project",
		],
	] as const)(
		"names each type's default and where it was set, from the %s",
		async (_, defaults, line) => {
			const outcome = await run(
				"list_models",
				{},
				{ modelDefaults: () => defaults },
			);

			expect(String(outcome.ok && outcome.output)).toContain(
				`Videos (type video)\nDefault: ${line}\n`,
			);
		},
	);
});

describe("a call the editor cannot run", () => {
	it("rejects a tool nothing can run", async () => {
		const outcome = await executeToolCall(
			{ toolName: "render_video", input: {} },
			context(),
		);

		expect(outcome).toEqual({
			ok: false,
			errorText: "render_video is not a tool.",
		});
	});
});

describe("presentToolCall", () => {
	it("presents nothing for a tool it does not know", () => {
		expect(presentToolCall("set_narrator", { name: "Red" })).toBeNull();
	});
});
