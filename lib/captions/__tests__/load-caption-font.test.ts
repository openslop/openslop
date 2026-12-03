import { afterEach, describe, expect, it, vi } from "vitest";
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
