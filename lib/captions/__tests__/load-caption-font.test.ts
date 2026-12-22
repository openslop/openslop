import {
	loadFontFromInfo,
	loadVariableFontFromInfo,
} from "@remotion/google-fonts/from-info";
import { beforeEach, afterEach, describe, expect, it, vi } from "vitest";
import { loadCaptionFont } from "../load-caption-font";

vi.mock("@remotion/google-fonts/from-info", () => {
	const loaded = { waitUntilDone: async () => undefined };
	return {
		loadFontFromInfo: vi.fn(() => loaded),
		loadVariableFontFromInfo: vi.fn(() => loaded),
	};
});

const uploaded = (url: string) => ({ url, name: "Kalam Bold" });

describe("loadCaptionFont", () => {
	let added: { family: string; source: string }[];

	beforeEach(() => {
		added = [];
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
	});

	afterEach(() => vi.unstubAllGlobals());

	it("loads an uploaded font from its own URL", async () => {
		const url =
			"https://blob.example.com/assets/upload/user/abc/Kalam_Bold.ttf";

		await loadCaptionFont(uploaded(url));

		expect(added).toEqual([
			expect.objectContaining({ family: url, source: `url("${url}")` }),
		]);
	});

	it.each([
		"https://blob.example.com/assets/a.woff2),url(https://evil.com/?d=1",
		'https://blob.example.com/assets/a.woff2"),url("https://evil.com/?d=1',
	])(
		"keeps a URL in one CSS string, so it can't add a source: %s",
		async (url) => {
			await loadCaptionFont(uploaded(url));

			expect(added[0]?.source).toBe(`url(${JSON.stringify(url)})`);
			expect(added[0]?.source.match(/(?<!\\)"/g)).toHaveLength(2);
		},
	);
});

describe("loadCaptionFont with a Google font", () => {
	const options = (load: (...args: never[]) => unknown) =>
		vi.mocked(load).mock.calls.map((args) => args[2]);

	it("loads every subset, so captions in any script draw in the font", async () => {
		await loadCaptionFont("Noto Sans JP");

		expect(options(loadVariableFontFromInfo)).toEqual([
			expect.objectContaining({
				subsets: expect.arrayContaining(["japanese", "latin"]),
			}),
		]);
	});

	it("loads the regular and bold cuts a static font has", async () => {
		await loadCaptionFont("Poppins");
		await loadCaptionFont("Bebas Neue");

		expect(options(loadFontFromInfo)).toEqual([
			expect.objectContaining({ weights: ["400", "700"] }),
			expect.objectContaining({ weights: ["400"] }),
		]);
	});
});
