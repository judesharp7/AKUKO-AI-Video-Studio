import { NextRequest, NextResponse } from "next/server";
import { withAuthenticatedUser, type AuthenticatedUser } from "@/lib/api/auth";
import { getActiveUser, getOwnedScene, readDb, writeDb } from "@/lib/db/store";
import { runSceneGeneration } from "@/lib/workflow/pipeline";

async function POSTHandler(_req: NextRequest, { params }: { params: Promise<{ id: string }> }, authUser: AuthenticatedUser) {
  const { id } = await params;
  const db = readDb();
  const scene = getOwnedScene(db, authUser.id, id);
  if (!scene) {
    return NextResponse.json({ error: { code: "NOT_FOUND", userMessage: "Scene not found." } }, { status: 404 });
  }

  const user = getActiveUser(db, authUser.id);
  const projectScenes = db.scenes.filter((s) => s.project_id === scene.project_id).sort((a, b) => a.position - b.position);
  const idx = projectScenes.findIndex((s) => s.id === scene.id);
  const prevScene = idx > 0 ? projectScenes[idx - 1] : undefined;

  const result = await runSceneGeneration(db, scene, user.id, prevScene);
  writeDb(db);

  return NextResponse.json({ scene: result.scene, takeId: result.takeId, creditBalance: user.credit_balance });
}

export const POST = withAuthenticatedUser(POSTHandler);
