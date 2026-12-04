import { NextRequest, NextResponse } from "next/server";
import { withAuthenticatedUser, type AuthenticatedUser } from "@/lib/api/auth";
import { modelRegistry } from "@/lib/providers";
import { getOwnedScene, readDb, writeDb } from "@/lib/db/store";

async function PATCHHandler(req: NextRequest, { params }: { params: Promise<{ id: string }> }, authUser: AuthenticatedUser) {
  const { id } = await params;
  const body = await req.json();
  const db = readDb();
  const idx = db.scenes.findIndex((s) => s.id === id && getOwnedScene(db, authUser.id, s.id));
  if (idx === -1) {
    return NextResponse.json({ error: { code: "NOT_FOUND", userMessage: "Scene not found." } }, { status: 404 });
  }

  if (typeof body.duration_seconds === "number") {
    const check = modelRegistry.validateSceneDuration(body.duration_seconds);
    if (!check.valid) {
      return NextResponse.json({ error: { code: "DURATION_LIMIT", userMessage: check.message } }, { status: 400 });
    }
  }

  if (
    Array.isArray(body.character_ids) &&
    body.character_ids.some((characterId: string) => !db.characters.some((character) => character.id === characterId && character.user_id === authUser.id))
  ) {
    return NextResponse.json({ error: { code: "NOT_FOUND", userMessage: "Character not found." } }, { status: 404 });
  }

  db.scenes[idx] = {
    ...db.scenes[idx],
    ...body,
    id,
    project_id: db.scenes[idx].project_id,
    updated_at: new Date().toISOString(),
  };
  writeDb(db);
  return NextResponse.json({ scene: db.scenes[idx] });
}

async function DELETEHandler(_req: NextRequest, { params }: { params: Promise<{ id: string }> }, authUser: AuthenticatedUser) {
  const { id } = await params;
  const db = readDb();
  if (!getOwnedScene(db, authUser.id, id)) {
    return NextResponse.json({ error: { code: "NOT_FOUND", userMessage: "Scene not found." } }, { status: 404 });
  }
  db.scenes = db.scenes.filter((s) => s.id !== id);
  writeDb(db);
  return NextResponse.json({ deleted: true });
}

export const PATCH = withAuthenticatedUser(PATCHHandler);
export const DELETE = withAuthenticatedUser(DELETEHandler);
