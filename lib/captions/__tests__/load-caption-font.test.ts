import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { loadCaptionFont } from "../load-caption-font";

const UPLOADED = {
	url: "https://blob.example.com/assets/upload/user/abc/Kalam_Bold.ttf",
	name: "Kalam Bold",
};

describe("loadCaptionFont", () => {
	afterEach(() => vi.unstubAllGlobals());

	it("loads an uploaded font from its own URL, not a bundled path", async () => {
		const added: { family: string; source: string }[] = [];
		vi.stubGlobal(
			"FontFace",
			class {
				constructor(
					readonly family: string,
					readonly source: string,
				) {}
				async load() {
					return this;
				}
			},
		);
		vi.stubGlobal("document", {
			fonts: { add: (face: (typeof added)[number]) => added.push(face) },
		});

		await loadCaptionFont(UPLOADED, (file) => `/fonts/${file}`);

		expect(added).toEqual([
			expect.objectContaining({
				family: UPLOADED.url,
				source: `url(${UPLOADED.url})`,
			}),
		]);
	});
});

describe("loadCaptionFont with a sliced face", () => {
	const SLICES = [
		{ file: "captions/NotoSansJP/0.woff2", unicodeRange: "U+3041-3096" },
		{ file: "captions/NotoSansJP/latin.woff2", unicodeRange: "U+0000-00FF" },
	];
	type Face = {
		family: string;
		source: string;
		descriptors: FontFaceDescriptors;
		loaded: boolean;
	};
	let added: Face[];
	let loadedText: string[];

	beforeEach(() => {
		added = [];
		loadedText = [];
		vi.stubGlobal(
			"FontFace",
			class {
				loaded = false;
				constructor(
					readonly family: string,
					readonly source: string,
					readonly descriptors: FontFaceDescriptors,
				) {}
				async load() {
					this.loaded = true;
					return this;
				}
			},
		);
		vi.stubGlobal("document", {
			fonts: {
				add: (face: Face) => added.push(face),
				load: async (_: string, text: string) => loadedText.push(text),
			},
		});
	});

	afterEach(() => vi.unstubAllGlobals());

	const stubManifest = (response: Partial<Response>) =>
		vi.stubGlobal(
			"fetch",
			vi.fn(async () => ({ ok: true, json: async () => SLICES, ...response })),
		);

	it("registers each slice for its range without fetching it", async () => {
		stubManifest({});

		await loadCaptionFont("notoSansJp", (file) => `/fonts/${file}`);

		expect(fetch).toHaveBeenCalledWith(
			"/fonts/captions/NotoSansJP/slices.json",
		);
		expect(added).toEqual(
			SLICES.map(({ file, unicodeRange }) =>
				expect.objectContaining({
					family: "Noto Sans JP",
					source: `url(/fonts/${file})`,
					descriptors: expect.objectContaining({ unicodeRange }),
					loaded: false,
				}),
			),
		);
		expect(loadedText).toEqual([]);
	});

	it("waits for the slices the given text uses", async () => {
		stubManifest({});

		await loadCaptionFont("notoSansKr", (file) => `/fonts/${file}`, "안녕");

		expect(loadedText).toEqual(["안녕"]);
	});

	it("retries a manifest that failed to load", async () => {
		stubManifest({ ok: false, status: 404, statusText: "Not Found" });
		await expect(
			loadCaptionFont("notoSansSc", (file) => `/fonts/${file}`),
		).rejects.toThrow("404");

		stubManifest({});
		await loadCaptionFont("notoSansSc", (file) => `/fonts/${file}`);

		expect(added).toHaveLength(SLICES.length);
	});
});
