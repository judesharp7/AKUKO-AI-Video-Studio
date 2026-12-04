import "server-only";
import crypto from "crypto";
import { createClient } from "@supabase/supabase-js";

export interface SignedUrlResult {
  uploadUrl: string;
  storageKey: string;
  expiresInSeconds: number;
  provider: "supabase";
}

export function isR2Configured(): boolean {
  return Boolean(
    process.env.R2_ACCESS_KEY_ID &&
      process.env.R2_SECRET_ACCESS_KEY &&
      process.env.R2_BUCKET_NAME &&
      process.env.R2_ENDPOINT
  );
}

export function isSupabaseStorageConfigured(): boolean {
  return Boolean(
    process.env.NEXT_PUBLIC_SUPABASE_URL &&
      process.env.SUPABASE_SERVICE_ROLE_KEY
  );
}

export async function createSignedUploadUrl(
  userId: string,
  assetId: string,
  filename: string
): Promise<SignedUrlResult> {
  if (isR2Configured()) {
    throw new Error("R2 uploads are disabled until SigV4 signing is configured.");
  }
  if (!isSupabaseStorageConfigured()) {
    throw new Error("Supabase Storage is not configured.");
  }

  const cleanName = filename.replace(/[^a-zA-Z0-9._-]/g, "_");
  const storageKey = `${userId}/${assetId}/${Date.now()}-${crypto.randomBytes(4).toString("hex")}-${cleanName}`;
  const expiresInSeconds = 900; // 15 minutes

  const supabase = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!,
    { auth: { persistSession: false } }
  );
  const bucket = process.env.SUPABASE_STORAGE_BUCKET || "akuko-assets";
  const { data, error } = await supabase.storage
    .from(bucket)
    .createSignedUploadUrl(storageKey);

  if (error) {
    throw new Error(`Unable to create Supabase Storage upload URL: ${error.message}`);
  }

  return {
    uploadUrl: data.signedUrl,
    storageKey,
    expiresInSeconds,
    provider: "supabase",
  };
}

