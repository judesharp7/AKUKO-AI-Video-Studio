import { NextRequest, NextResponse } from "next/server";
import { withAuthenticatedUser, type AuthenticatedUser } from "@/lib/api/auth";
import { getOwnedProject, readDb, writeDb } from "@/lib/db/store";

async function GETHandler(_req: NextRequest, { params }: { params: Promise<{ id: string }> }, authUser: AuthenticatedUser) {
  const { id } = await params;
  const db = readDb();
  const project = getOwnedProject(db, authUser.id, id);
  if (!project) {
    return NextResponse.json({ error: { code: "NOT_FOUND", userMessage: "Project not found." } }, { status: 404 });
  }
  const scenes = db.scenes.filter((s) => s.project_id === id).sort((a, b) => a.position - b.position);
  return NextResponse.json({ project: { ...project, scene_count: scenes.length } });
}

async function PATCHHandler(req: NextRequest, { params }: { params: Promise<{ id: string }> }, authUser: AuthenticatedUser) {
  const { id } = await params;
  const body = await req.json();
  const db = readDb();
  const idx = db.projects.findIndex((p) => p.id === id && p.user_id === authUser.id);
  if (idx === -1) {
    return NextResponse.json({ error: { code: "NOT_FOUND", userMessage: "Project not found." } }, { status: 404 });
  }
  db.projects[idx] = {
    ...(body && typeof body === "object" ? body : {}),
    ...body,
    id,
    user_id: authUser.id,
    updated_at: new Date().toISOString(),
  };
  writeDb(db);
  return NextResponse.json({ project: db.projects[idx] });
}

async function DELETEHandler(_req: NextRequest, { params }: { params: Promise<{ id: string }> }, authUser: AuthenticatedUser) {
  const { id } = await params;
  const db = readDb();
  if (!getOwnedProject(db, authUser.id, id)) {
    return NextResponse.json({ error: { code: "NOT_FOUND", userMessage: "Project not found." } }, { status: 404 });
  }
  db.projects = db.projects.filter((p) => p.id !== id);
  db.scenes = db.scenes.filter((s) => s.project_id !== id);
  db.scripts = db.scripts.filter((sc) => sc.project_id !== id);
  db.timelines = db.timelines.filter((timeline) => timeline.project_id !== id);
  db.subtitles = db.subtitles.filter((subtitle) => subtitle.project_id !== id);
  db.exports = db.exports.filter((record) => record.project_id !== id);
  writeDb(db);
  return NextResponse.json({ deleted: true });
}

export const GET = withAuthenticatedUser(GETHandler);
export const PATCH = withAuthenticatedUser(PATCHHandler);
export const DELETE = withAuthenticatedUser(DELETEHandler);
