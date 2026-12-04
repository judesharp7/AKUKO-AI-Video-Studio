import { NextRequest, NextResponse } from "next/server";
import { withAuthenticatedUser, type AuthenticatedUser } from "@/lib/api/auth";
import { createSignedUploadUrl } from "@/lib/storage/r2";
import { getActiveUser, readDb, writeDb } from "@/lib/db/store";
import type { Asset, AssetType } from "@/types/database";
import crypto from "crypto";
import { z } from "zod";

const uploadRequestSchema = z.object({
  filename: z.string().min(1).max(255),
  contentType: z.string().regex(/^[\w.+-]+\/[\w.+-]+$/).max(100),
}).strict();

function getAssetType(contentType: string): AssetType | null {
  if (/^image\/(?!svg\+xml$)[\w.+-]+$/.test(contentType)) return "image";
  if (/^video\/[\w.+-]+$/.test(contentType)) return "video";
  if (/^audio\/[\w.+-]+$/.test(contentType)) return "audio";
  if (contentType === "text/vtt" || contentType === "application/x-subrip") {
    return "subtitle";
  }
  return null;
}

async function POSTHandler(req: NextRequest, context: { params: Promise<Record<string, never>> }, authUser: AuthenticatedUser) {
  const parsed = uploadRequestSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid upload request" }, { status: 400 });
  }
  const assetType = getAssetType(parsed.data.contentType);
  if (!assetType) {
    return NextResponse.json({ error: "Unsupported asset type" }, { status: 400 });
  }

  const db = readDb();
  const user = getActiveUser(db, authUser.id);
  const assetId = crypto.randomUUID();
  const signed = await createSignedUploadUrl(user.id, assetId, parsed.data.filename);
  const asset: Asset = {
    id: assetId,
    user_id: user.id,
    type: assetType,
    storage_key: signed.storageKey,
    mimetype: parsed.data.contentType,
    created_at: new Date().toISOString(),
  };
  db.assets.unshift(asset);
  writeDb(db);
  return NextResponse.json({ ...signed, assetId });
}

export const POST = withAuthenticatedUser(POSTHandler);
