import { NextRequest, NextResponse } from "next/server";
import { withAuthenticatedUser, type AuthenticatedUser } from "@/lib/api/auth";
import crypto from "crypto";
import type { SubtitleCue, SubtitlePreset } from "@/types/database";
import { getOwnedProject, readDb, writeDb } from "@/lib/db/store";
import { generateSubtitlesFromScenes } from "@/lib/workflow/pipeline";

async function GETHandler(_req: NextRequest, { params }: { params: Promise<{ id: string }> }, authUser: AuthenticatedUser) {
  const { id } = await params;
  const db = readDb();
  if (!getOwnedProject(db, authUser.id, id)) {
    return NextResponse.json({ error: { code: "NOT_FOUND", userMessage: "Project not found." } }, { status: 404 });
  }
  const sub = db.subtitles.find((s) => s.project_id === id) ?? null;
  return NextResponse.json({ subtitle: sub });
}

async function POSTHandler(req: NextRequest, { params }: { params: Promise<{ id: string }> }, authUser: AuthenticatedUser) {
  const { id } = await params;
  const body = (await req.json().catch(() => ({}))) as {
    style_preset?: SubtitlePreset;
    cues?: SubtitleCue[];
    autoGenerate?: boolean;
  };
  const db = readDb();
  if (!getOwnedProject(db, authUser.id, id)) {
    return NextResponse.json({ error: { code: "NOT_FOUND", userMessage: "Project not found." } }, { status: 404 });
  }

  const scenes = db.scenes.filter((s) => s.project_id === id).sort((a, b) => a.position - b.position);
  const cues = body.cues ?? generateSubtitlesFromScenes(scenes);
  const existingIdx = db.subtitles.findIndex((s) => s.project_id === id);

  const record = {
    id: existingIdx !== -1 ? db.subtitles[existingIdx].id : crypto.randomUUID(),
    project_id: id,
    cues,
    style_preset: body.style_preset ?? (existingIdx !== -1 ? db.subtitles[existingIdx].style_preset : "clean"),
    created_at: new Date().toISOString(),
  };

  if (existingIdx !== -1) {
    db.subtitles[existingIdx] = record;
  } else {
    db.subtitles.unshift(record);
  }
  writeDb(db);
  return NextResponse.json({ subtitle: record });
}

export const GET = withAuthenticatedUser(GETHandler);
export const POST = withAuthenticatedUser(POSTHandler);
