import { type Brand, type Logo, logo } from "@/lib/logos";

/** Model names carry their maker's name, so the maker reads off the name. */
const MAKER_BRANDS: [RegExp, Brand][] = [
	[/claude/i, "claude"],
	[/\bgpt/i, "openai"],
	[/gemini|veo|imagen|lyria/i, "gemini"],
	[/kling/i, "kling"],
	[/\bwan\b/i, "alibaba"],
	[/grok/i, "grok"],
	[/muse/i, "muse"],
	[/sonic/i, "cartesia"],
	[/eleven|scribe/i, "elevenlabs"],
];

export type ModelMaker = { brand: Brand; logo: Logo };

/** Who made a model, if its maker has a logo. */
export function modelMaker(model: string): ModelMaker | undefined {
	const brand = MAKER_BRANDS.find(([pattern]) => pattern.test(model))?.[1];
	return brand && { brand, logo: logo(brand) };
}
