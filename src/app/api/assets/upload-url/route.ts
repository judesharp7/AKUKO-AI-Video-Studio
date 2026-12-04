import { NextRequest, NextResponse } from "next/server";
import { withAuthenticatedUser, type AuthenticatedUser } from "@/lib/api/auth";
import { createSignedUploadUrl } from "@/lib/storage/r2";
import { getActiveUser, readDb } from "@/lib/db/store";

async function POSTHandler(req: NextRequest, context: { params: Promise<Record<string, never>> }, authUser: AuthenticatedUser) {
  const body = (await req.json().catch(() => ({}))) as { filename?: string; contentType?: string };
  const db = readDb();
  const user = getActiveUser(db, authUser.id);
  const signed = await createSignedUploadUrl(
    user.id,
    body.filename || "asset.bin",
    body.contentType || "application/octet-stream"
  );
  return NextResponse.json(signed);
}

export const POST = withAuthenticatedUser(POSTHandler);
