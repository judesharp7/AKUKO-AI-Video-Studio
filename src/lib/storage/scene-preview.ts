import "server-only";
import { createAdminClient } from "@/lib/supabase/admin";
import { StudioStoreError } from "@/lib/db/store";

export async function signScenePreview(
  userId: string,
  projectId: string,
  sceneId: string,
  storageKey?: string | null,
): Promise<string | null> {
  if (!storageKey) return null;
  const expectedPrefix = `${userId}/${projectId}/scenes/${sceneId}/`;
  if (
    !storageKey.startsWith(expectedPrefix) ||
    storageKey.includes("..") ||
    storageKey.includes("\\")
  ) {
    return null;
  }

  const bucket = process.env.SUPABASE_STORAGE_BUCKET || "akuko-assets";
  const { data, error } = await createAdminClient()
    .storage.from(bucket)
    .createSignedUrl(storageKey, 900);
  if (error || !data?.signedUrl) {
    throw new StudioStoreError("Unable to create a private scene preview URL.", 503);
  }
  return data.signedUrl;
}
