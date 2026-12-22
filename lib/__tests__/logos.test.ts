import { readdirSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { type Brand, logo } from "../logos";

const files = readdirSync(path.join(process.cwd(), "public/logos"));
const brands = files
	.filter((file) => !file.endsWith("-white.svg"))
	.map((file) => file.replace(/\.svg$/, "") as Brand);

describe("logo", () => {
	it.each(brands)(
		"pairs %s with its white copy only if one exists",
		(brand) => {
			const white = files.includes(`${brand}-white.svg`);
			expect(logo(brand)).toEqual({
				light: `/logos/${brand}.svg`,
				...(white && { dark: `/logos/${brand}-white.svg` }),
			});
		},
	);
});
