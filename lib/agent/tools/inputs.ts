import { z } from "zod";

/** The elements a tool acts on; left out, the tool picks them. */
export const optionalElementIds = z
	.array(z.string().min(1))
	.min(1)
	.optional()
	.describe("Element ids from read_script.");

export const atLeastOne = (what: string) =>
	[
		(input: object) => Object.keys(input).length > 0,
		{ error: `name at least one ${what} to change` },
	] as const;
