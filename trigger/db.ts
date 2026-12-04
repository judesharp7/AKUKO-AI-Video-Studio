import crypto from "node:crypto";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import type { StudioDatabase } from "@/lib/db/studio-core";

const TABLE_ARRAYS: Array<keyof StudioDatabase> = [
  "users",
  "credit_ledger",
  "projects",
  "characters",
  "scripts",
  "scenes",
  "takes",
  "assets",
  "timelines",
  "subtitles",
  "exports",
  "processedWebhooks",
];

function getAdminClient(): SupabaseClient {
  if (typeof window !== "undefined") {
    throw new Error("Trigger database access is server-only.");
  }
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL || process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) throw new Error("Supabase task credentials are not configured.");
  return createClient(url, key, { auth: { autoRefreshToken: false, persistSession: false } });
}

function assertTrustedMediaUrl(url: URL) {
  const allowedHost =
    url.hostname === "storage.googleapis.com" ||
    url.hostname === "fal.media" ||
    url.hostname.endsWith(".fal.media");
  if (url.protocol !== "https:" || !allowedHost) {
    throw new Error("The video provider returned an unsupported media URL.");
  }
}

async function fetchGeneratedVideo(outputUrl: string): Promise<Response> {
  let url = new URL(outputUrl);
  for (let redirects = 0; redirects <= 3; redirects++) {
    assertTrustedMediaUrl(url);
    const response = await fetch(url, { redirect: "manual" });
    if (response.status < 300 || response.status >= 400) return response;
    const location = response.headers.get("location");
    await response.body?.cancel();
    if (!location || redirects === 3) break;
    url = new URL(location, url);
  }
  throw new Error("The video provider returned an invalid redirect.");
}

function emptyDatabase(): StudioDatabase {
  return {
    users: [],
    credit_ledger: [],
    projects: [],
    characters: [],
    scripts: [],
    scenes: [],
    takes: [],
    assets: [],
    timelines: [],
    subtitles: [],
    exports: [],
    processedWebhooks: [],
  };
}

function validateDatabase(value: unknown, userId: string): StudioDatabase {
  if (!value || typeof value !== "object") throw new Error("Stored user state is invalid.");
  const db = value as Partial<StudioDatabase>;
  if (TABLE_ARRAYS.some((key) => !Array.isArray(db[key]))) {
    throw new Error("Stored user state has an invalid shape.");
  }

  const state = db as StudioDatabase;
  const projectIds = new Set(state.projects.map((project) => project.id));
  const sceneIds = new Set(state.scenes.map((scene) => scene.id));
  const owners = [
    ...state.users.map((record) => record.id),
    ...state.projects.map((record) => record.user_id),
    ...state.characters.map((record) => record.user_id),
    ...state.assets.map((record) => record.user_id),
    ...state.credit_ledger.map((record) => record.user_id),
  ];
  const projectChildren = [
    ...state.scenes,
    ...state.scripts,
    ...state.timelines,
    ...state.subtitles,
    ...state.exports,
  ];

  if (
    owners.some((ownerId) => ownerId !== userId) ||
    projectChildren.some((record) => !projectIds.has(record.project_id)) ||
    state.takes.some((take) => !sceneIds.has(take.scene_id))
  ) {
    throw new Error("Stored user state failed ownership validation.");
  }
  return state;
}

export async function updateUserStudioState<T>(
  userId: string,
  update: (db: StudioDatabase) => Promise<T> | T,
): Promise<T> {
  const admin = getAdminClient();
  const { data, error } = await admin
    .from("user_studio_state")
    .select("state, revision")
    .eq("user_id", userId)
    .maybeSingle();
  if (error) throw new Error("Unable to load user state for the generation task.");

  const db = data ? validateDatabase(data.state, userId) : emptyDatabase();
  const result = await update(db);
  const { error: saveError } = await admin.rpc("save_user_studio_state", {
    p_user_id: userId,
    p_state: db,
    p_expected_revision: data ? Number(data.revision) : null,
  });
  if (saveError?.code === "40001") throw new Error("User state changed while a generation task was running.");
  if (saveError) throw new Error("Unable to save user state from the generation task.");
  return result;
}

export async function uploadGeneratedSceneVideo(input: {
  userId: string;
  projectId: string;
  sceneId: string;
  takeId: string;
  outputUrl: string;
  contentType?: string;
}) {
  const response = await fetchGeneratedVideo(input.outputUrl);
  if (!response.ok || !response.body) throw new Error("Unable to download the generated video.");

  const responseContentType = response.headers.get("content-type") || "";
  const contentType = responseContentType.toLowerCase().includes("video/mp4")
    ? responseContentType
    : input.contentType || responseContentType;
  if (!contentType.toLowerCase().includes("video/mp4")) {
    throw new Error("The video provider returned a file that is not an MP4.");
  }

  const declaredSize = Number(response.headers.get("content-length") || 0);
  const maxBytes = 100 * 1024 * 1024;
  if (declaredSize > maxBytes) throw new Error("The generated clip exceeds the storage size limit.");

  const chunks: Uint8Array[] = [];
  let totalBytes = 0;
  const reader = response.body.getReader();
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    totalBytes += value.byteLength;
    if (totalBytes > maxBytes) {
      await reader.cancel();
      throw new Error("The generated clip exceeds the storage size limit.");
    }
    chunks.push(value);
  }
  if (totalBytes === 0) throw new Error("The video provider returned an empty file.");

  const video = Buffer.concat(chunks, totalBytes);
  const checksum = crypto.createHash("sha256").update(video).digest("hex");
  const storageKey = `${input.userId}/${input.projectId}/scenes/${input.sceneId}/${input.takeId}.mp4`;
  const bucket = process.env.SUPABASE_STORAGE_BUCKET || "akuko-assets";
  const admin = getAdminClient();
  const { error: uploadError } = await admin.storage.from(bucket).upload(storageKey, video, {
    contentType: "video/mp4",
    upsert: true,
  });
  if (uploadError) throw new Error("Unable to copy the generated clip into private storage.");

  const directory = `${input.userId}/${input.projectId}/scenes/${input.sceneId}`;
  const { data: objects, error: listError } = await admin.storage.from(bucket).list(directory, {
    search: `${input.takeId}.mp4`,
  });
  const uploaded = objects?.find((object) => object.name === `${input.takeId}.mp4`);
  const storedSize = Number(uploaded?.metadata?.size);
  if (listError || !uploaded || storedSize !== totalBytes) {
    throw new Error("The stored video size could not be verified.");
  }

  return { storageKey, sizeBytes: totalBytes, checksum };
}
