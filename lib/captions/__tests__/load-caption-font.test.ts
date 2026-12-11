import { beforeEach, afterEach, describe, expect, it, vi } from "vitest";
import { CAPTION_FONT_SPECS, captionFontFamily } from "../caption-fonts";
import { loadCaptionFont } from "../load-caption-font";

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

	it("loads an uploaded font from its own URL, not a bundled path", async () => {
		const url =
			"https://blob.example.com/assets/upload/user/abc/Kalam_Bold.ttf";

		await loadCaptionFont(uploaded(url), (file) => `/fonts/${file}`);

		expect(added).toEqual([
			expect.objectContaining({ family: url, source: `url("${url}")` }),
		]);
	});

	it("loads a bundled face from where the bundle serves its file", async () => {
		const [{ file }] = CAPTION_FONT_SPECS.inter.files;

		await loadCaptionFont("inter", (path) => `/fonts/${path}`);

		expect(added).toEqual([
			expect.objectContaining({
				family: captionFontFamily("inter"),
				source: `url("/fonts/${file}")`,
			}),
		]);
	});

	it.each([
		"https://blob.example.com/assets/a.woff2),url(https://evil.com/?d=1",
		'https://blob.example.com/assets/a.woff2"),url("https://evil.com/?d=1',
	])(
		"keeps a URL in one CSS string, so it can't add a source: %s",
		async (url) => {
			await loadCaptionFont(uploaded(url), (file) => `/fonts/${file}`);

			expect(added[0]?.source).toBe(`url(${JSON.stringify(url)})`);
			expect(added[0]?.source.match(/(?<!\\)"/g)).toHaveLength(2);
		},
	);
});
