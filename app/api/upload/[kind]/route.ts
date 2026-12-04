import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { createLocalUploadToken } from "@/lib/api/local-storage";
import { notFound } from "@/lib/api/response";
import { createSessionRouteHandler } from "@/lib/api/route-handler";
import { isLocalMode } from "@/lib/local-mode";
import {
	LocalUploadGrant,
	LocalUploadRequest,
	UPLOAD_KINDS,
	type FileKind,
} from "@/lib/upload/upload-files";
import { fromKeys, keysOf } from "@/lib/utils";

const ClientTokenRequestSchema = z.object({
	type: z.literal("blob.generate-client-token"),
	payload: LocalUploadRequest.extend({
		clientPayload: z.string().nullable(),
		multipart: z.boolean(),
	}),
});

const localUploadHandler = (kind: FileKind) =>
	createSessionRouteHandler({
		schema: LocalUploadRequest,
		label: `upload/${kind}`,
		handle: async ({ input }) =>
			NextResponse.json<LocalUploadGrant>({
				token: await createLocalUploadToken(input.pathname),
			}),
	});

const blobUploadHandler = (kind: FileKind) =>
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

const paramsSchema = z.object({ kind: z.enum(keysOf(UPLOAD_KINDS)) });

const uploadHandlers = fromKeys(
	keysOf(UPLOAD_KINDS),
	isLocalMode() ? localUploadHandler : blobUploadHandler,
);

/** Lets the browser upload a file straight to the blob store, past the function body limit. */
export const POST = async (
	request: NextRequest,
	context: { params: Promise<unknown> },
) => {
	const parsed = paramsSchema.safeParse(await context.params);
	return parsed.success
		? uploadHandlers[parsed.data.kind](request)
		: notFound();
};
