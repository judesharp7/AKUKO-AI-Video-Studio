import { NextRequest, NextResponse } from "next/server";
import { withAuthenticatedUser, type AuthenticatedUser } from "@/lib/api/auth";
import { getOwnedCharacter, readDb, writeDb } from "@/lib/db/store";

async function GETHandler(_req: NextRequest, { params }: { params: Promise<{ id: string }> }, authUser: AuthenticatedUser) {
  const { id } = await params;
  const db = readDb();
  const character = getOwnedCharacter(db, authUser.id, id);
  if (!character) {
    return NextResponse.json({ error: { code: "NOT_FOUND", userMessage: "Character not found." } }, { status: 404 });
  }
  return NextResponse.json({ character });
}

async function PATCHHandler(req: NextRequest, { params }: { params: Promise<{ id: string }> }, authUser: AuthenticatedUser) {
  const { id } = await params;
  const body = await req.json();
  const db = readDb();
  const idx = db.characters.findIndex((c) => c.id === id && c.user_id === authUser.id);
  if (idx === -1) {
    return NextResponse.json({ error: { code: "NOT_FOUND", userMessage: "Character not found." } }, { status: 404 });
  }
  if (db.characters[idx].locked && body.reference_urls) {
    return NextResponse.json(
      { error: { code: "CHARACTER_LOCKED", userMessage: "Unlock character before modifying reference images." } },
      { status: 400 }
    );
  }
  db.characters[idx] = { ...db.characters[idx], ...body, id, user_id: authUser.id, updated_at: new Date().toISOString() };
  writeDb(db);
  return NextResponse.json({ character: db.characters[idx] });
}

async function DELETEHandler(_req: NextRequest, { params }: { params: Promise<{ id: string }> }, authUser: AuthenticatedUser) {
  const { id } = await params;
  const db = readDb();
  if (!getOwnedCharacter(db, authUser.id, id)) {
    return NextResponse.json({ error: { code: "NOT_FOUND", userMessage: "Character not found." } }, { status: 404 });
  }
  db.characters = db.characters.filter((c) => c.id !== id || c.user_id !== authUser.id);
  writeDb(db);
  return NextResponse.json({ deleted: true });
}

export const GET = withAuthenticatedUser(GETHandler);
export const PATCH = withAuthenticatedUser(PATCHHandler);
export const DELETE = withAuthenticatedUser(DELETEHandler);
