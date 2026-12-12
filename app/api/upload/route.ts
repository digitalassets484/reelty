import { NextResponse } from "next/server";
import { handleUpload, type HandleUploadBody } from "@vercel/blob/client";
import { getSessionAgentId } from "@/lib/auth";
import { UPLOAD_RULES, isUploadKind, uploadPrefix } from "@/lib/uploads";

export const runtime = "nodejs";

// Issues short-lived tokens so the browser uploads straight to Vercel Blob.
// Files never pass through this function, so Vercel's ~4.5 MB request limit
// doesn't apply. The URL is recorded afterwards by the saveUpload server action.
export async function POST(request: Request) {
  if (!process.env.BLOB_READ_WRITE_TOKEN) {
    return NextResponse.json({ error: "File storage is not configured" }, { status: 503 });
  }
  const agentId = await getSessionAgentId();
  if (!agentId) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }

  const body = (await request.json()) as HandleUploadBody;
  try {
    const result = await handleUpload({
      body,
      request,
      onBeforeGenerateToken: async (pathname, clientPayload) => {
        const kind = clientPayload;
        if (!isUploadKind(kind)) throw new Error("Unknown upload kind");
        if (!pathname.startsWith(uploadPrefix(agentId, kind))) throw new Error("Invalid upload path");
        const rules = UPLOAD_RULES[kind];
        return {
          allowedContentTypes: rules.contentTypes,
          maximumSizeInBytes: rules.maxBytes,
          addRandomSuffix: true, // unguessable URLs
        };
      },
    });
    return NextResponse.json(result);
  } catch (e) {
    return NextResponse.json({ error: (e as Error).message }, { status: 400 });
  }
}
