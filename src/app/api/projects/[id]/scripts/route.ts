import { NextRequest, NextResponse } from "next/server";
import { withAuthenticatedUser, type AuthenticatedUser } from "@/lib/api/auth";
import crypto from "crypto";
import { getOwnedProject, readDb, writeDb } from "@/lib/db/store";

async function GETHandler(_req: NextRequest, { params }: { params: Promise<{ id: string }> }, authUser: AuthenticatedUser) {
  const { id } = await params;
  const db = readDb();
  if (!getOwnedProject(db, authUser.id, id)) {
    return NextResponse.json({ error: { code: "NOT_FOUND", userMessage: "Project not found." } }, { status: 404 });
  }
  const scripts = db.scripts.filter((s) => s.project_id === id).sort((a, b) => b.version - a.version);
  return NextResponse.json({ scripts, latest: scripts[0] ?? null });
}

async function POSTHandler(req: NextRequest, { params }: { params: Promise<{ id: string }> }, authUser: AuthenticatedUser) {
  const { id } = await params;
  const body = (await req.json()) as { story_json?: unknown; script_text?: string };
  const db = readDb();
  if (!getOwnedProject(db, authUser.id, id)) {
    return NextResponse.json({ error: { code: "NOT_FOUND", userMessage: "Project not found." } }, { status: 404 });
  }
  const existing = db.scripts.filter((s) => s.project_id === id);
  const nextVersion = existing.reduce((max, s) => Math.max(max, s.version), 0) + 1;

  const record = {
    id: crypto.randomUUID(),
    project_id: id,
    version: nextVersion,
    story_json: (body.story_json as never) ?? existing[0]?.story_json ?? null,
    script_text: body.script_text ?? existing[0]?.script_text ?? "",
    created_at: new Date().toISOString(),
  };

  db.scripts.unshift(record);
  writeDb(db);
  return NextResponse.json({ script: record }, { status: 201 });
}

export const GET = withAuthenticatedUser(GETHandler);
export const POST = withAuthenticatedUser(POSTHandler);
