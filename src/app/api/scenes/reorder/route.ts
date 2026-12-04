import { NextRequest, NextResponse } from "next/server";
import { withAuthenticatedUser, type AuthenticatedUser } from "@/lib/api/auth";
import { getOwnedScene, readDb, writeDb } from "@/lib/db/store";

async function POSTHandler(req: NextRequest, context: { params: Promise<Record<string, never>> }, authUser: AuthenticatedUser) {
  const body = (await req.json()) as { sceneIds?: string[] };
  const ids = body.sceneIds ?? [];
  if (!ids.length) {
    return NextResponse.json({ error: { code: "VALIDATION_ERROR", userMessage: "sceneIds array required" } }, { status: 400 });
  }

  const db = readDb();
  const scenes = ids.map((sceneId) => db.scenes.find((scene) => scene.id === sceneId && getOwnedScene(db, authUser.id, sceneId)));
  if (scenes.some((scene) => !scene)) {
    return NextResponse.json({ error: { code: "NOT_FOUND", userMessage: "Scene not found." } }, { status: 404 });
  }
  const now = new Date().toISOString();
  scenes.forEach((scene, index) => {
    scene!.position = (index + 1) * 1000;
    scene!.updated_at = now;
  });
  writeDb(db);
  return NextResponse.json({ reordered: true });
}

export const POST = withAuthenticatedUser(POSTHandler);
