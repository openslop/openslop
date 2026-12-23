import { z } from "zod";
import { BYOK_PROVIDERS } from "@/lib/connectors/provider-catalog";
import { HostedVoicePreviewSchema } from "@/lib/connectors/types";
import { blobStore } from "@/lib/blob";
import { MEDIA_RESOLUTIONS } from "@/lib/project/aspect-ratio";

export const byokProviderField = z.enum(BYOK_PROVIDERS);

// A malformed id makes Postgres throw on the cast; guid() matches every shape it accepts.
export const rowId = z.guid();

const POSITIVE_NUMBER = "must be a positive number";

export const positiveNumber = z
	.number({ error: POSITIVE_NUMBER })
	.positive({ error: POSITIVE_NUMBER });

export const coercedPositiveNumber = z
	.union([z.number(), z.string()])
	.transform(Number)
	.pipe(positiveNumber);

export const optionalVideoDuration = {
	duration: coercedPositiveNumber.optional(),
} as const;

export const optionalResolution = {
	resolution: z.enum(MEDIA_RESOLUTIONS).optional(),
} as const;

export const imageUrlOrDataUri = z
	.string()
	.regex(/^https?:\/\/|^data:image\/[a-z0-9+.-]+;base64,.+$/i, {
		error: "An image must be a data URI or an HTTP(S) URL",
	});

/** Media the server fetches itself comes only from our own store. */
export const storedUrl = (noun: string) =>
	z
		.url({ normalize: true, error: `${noun} must be an HTTP(S) URL` })
		.refine((url) => blobStore.holds(url), {
			error: `${noun} must be a file in our store`,
		});

/** A character in the shot: the avatar it looks like and the voice it speaks in. */
export const CharacterSchema = z.object({
	name: z.string().min(1, { error: "A character must be named" }),
	avatarUrl: imageUrlOrDataUri.optional(),
	voice: HostedVoicePreviewSchema.extend({
		url: storedUrl("A character voice"),
	}).optional(),
});

export const requiredVoiceId = z
	.string({ error: "voiceId is required" })
	.min(1, { error: "voiceId is required" });
