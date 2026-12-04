import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { loadStudioDatabaseForUser, StudioStoreError } from "@/lib/db/store";
import { hasValidWorkerSecret } from "@/lib/security/worker-auth";

const authorizationSchema = z.object({
  userId: z.string().uuid(),
  projectId: z.string().uuid(),
  inputAssetIds: z.array(z.string().uuid()).max(100).refine(
    (assetIds) => new Set(assetIds).size === assetIds.length,
    "Input asset IDs must be unique.",
  ),
}).strict();

export async function POST(request: NextRequest) {
  const expectedSecret = process.env.WORKER_SHARED_SECRET;
  if (!expectedSecret) {
    return NextResponse.json({ error: "Worker authorization is not configured" }, { status: 503 });
  }
  if (!hasValidWorkerSecret(request.headers.get("authorization"), expectedSecret)) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  const parsed = authorizationSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid authorization request" }, { status: 400 });
  }

  try {
    const { userId, projectId, inputAssetIds } = parsed.data;
    const { database } = await loadStudioDatabaseForUser(userId);
    const ownsProject = database.projects.some(
      (project) => project.id === projectId && project.user_id === userId,
    );
    const assets = inputAssetIds.map((assetId) =>
      database.assets.find((asset) => asset.id === assetId && asset.user_id === userId),
    );
    const ownsEveryInput = assets.every(
      (asset) =>
        asset &&
        (asset.storage_key.startsWith(`${userId}/`) ||
          asset.storage_key.startsWith(`users/${userId}/`)),
    );

    if (!ownsProject || !ownsEveryInput) {
      return NextResponse.json({ error: "Not found" }, { status: 404 });
    }

    return new Response(null, { status: 204 });
  } catch (error) {
    if (error instanceof StudioStoreError) {
      return NextResponse.json({ error: "Worker authorization is unavailable" }, { status: error.status });
    }
    throw error;
  }
}
