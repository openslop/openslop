import omit from "lodash/omit";
import { NextResponse } from "next/server";
import { z } from "zod";
import {
	MODEL_REF_KEYS,
	type ModelRef,
	type VoicePreviewResponse,
	type VoiceSearchResponse,
} from "@/lib/connectors/types";
import { voiceSearchParamsSchema } from "@/lib/project/types";
import { voicePreview } from "@/lib/providers/tts/voice-preview";
import { requiredVoiceId } from "./request-schema-fields";
import type { RouteFamily } from "./route-families";
import { createSessionQueryRouteHandler } from "./route-handler";

export const createVoiceSearchHandler = <TPicked extends ModelRef>(
	family: RouteFamily<TPicked>,
) =>
	createSessionQueryRouteHandler({
		schema: voiceSearchParamsSchema.and(family.model("speech")),
		label: "Voice search",
		handle: async ({ user, input }) => {
			const tts = await family.providerFor(user.id, "speech", input);
			const voices = await tts.search(omit(input, MODEL_REF_KEYS));
			return NextResponse.json<VoiceSearchResponse>({ voices });
		},
	});

const previewParamsSchema = z.object({ voiceId: requiredVoiceId });

export const createVoicePreviewHandler = <TPicked extends ModelRef>(
	family: RouteFamily<TPicked>,
) =>
	createSessionQueryRouteHandler({
		schema: previewParamsSchema.and(family.model("speech")),
		label: "Voice preview",
		handle: async ({ user, input }) => {
			const tts = await family.providerFor(user.id, "speech", input);
			return NextResponse.json<VoicePreviewResponse>(
				{ preview: await voicePreview(tts, input) },
				{ headers: { "Cache-Control": "private, max-age=3600" } },
			);
		},
	});
