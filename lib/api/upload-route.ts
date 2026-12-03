import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { isLocalMode } from "@/lib/local-mode";
import { fromKeys, keysOf } from "@/lib/utils";
import {
	LocalUploadGrant,
	LocalUploadRequest,
	UPLOAD_KINDS,
	type FileKind,
} from "@/lib/upload/upload-files";
import { createLocalUploadToken } from "./local-storage";
import { notFound } from "./response";
import { createSessionRouteHandler } from "./route-handler";

const ClientTokenRequestSchema = z.object({
	type: z.literal("blob.generate-client-token"),
	payload: LocalUploadRequest.extend({
		clientPayload: z.string().nullable(),
		multipart: z.boolean(),
	}),
});

const createLocalUploadRoute = (kind: FileKind) =>
	createSessionRouteHandler({
		schema: LocalUploadRequest,
		label: `upload/${kind}`,
		handle: async ({ input }) =>
			NextResponse.json<LocalUploadGrant>({
				token: await createLocalUploadToken(input.pathname),
			}),
	});

const createBlobUploadRoute = (kind: FileKind) =>
	createSessionRouteHandler({
		schema: ClientTokenRequestSchema,
		label: `upload/${kind}`,
		handle: async ({ input, request }) => {
			const { handleUpload } = await import("@vercel/blob/client");
			const response = await handleUpload({
				body: input,
				request,
				onBeforeGenerateToken: async () => ({
					allowedContentTypes: [...UPLOAD_KINDS[kind].contentTypes],
					maximumSizeInBytes: UPLOAD_KINDS[kind].maxBytes,
					addRandomSuffix: false,
				}),
			});
			return NextResponse.json(response);
		},
	});

const UploadRouteParams = z.object({ kind: z.enum(keysOf(UPLOAD_KINDS)) });

const handlers = fromKeys(
	keysOf(UPLOAD_KINDS),
	isLocalMode() ? createLocalUploadRoute : createBlobUploadRoute,
);

/** Lets the browser upload a file of the kind the path names straight to the blob store, past the function body limit. */
export const uploadRoute = async (
	request: NextRequest,
	context: { params: Promise<unknown> },
) => {
	const parsed = UploadRouteParams.safeParse(await context.params);
	return parsed.success ? handlers[parsed.data.kind](request) : notFound();
};
