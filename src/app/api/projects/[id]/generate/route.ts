import { NextRequest, NextResponse } from "next/server";
import { withAuthenticatedUser, type AuthenticatedUser } from "@/lib/api/auth";
import { getActiveUser, getOwnedProject, readDb, writeDb } from "@/lib/db/store";
import { runSceneGeneration } from "@/lib/workflow/pipeline";

async function POSTHandler(_req: NextRequest, { params }: { params: Promise<{ id: string }> }, authUser: AuthenticatedUser) {
  const { id } = await params;
  const db = readDb();
  const project = getOwnedProject(db, authUser.id, id);
  if (!project) {
    return NextResponse.json({ error: { code: "NOT_FOUND", userMessage: "Project not found." } }, { status: 404 });
  }

  const user = getActiveUser(db, authUser.id);
  const scenes = db.scenes.filter((s) => s.project_id === id).sort((a, b) => a.position - b.position);

  for (let i = 0; i < scenes.length; i++) {
    if (scenes[i].status !== "complete" && scenes[i].status !== "approved") {
      await runSceneGeneration(db, scenes[i], user.id, i > 0 ? scenes[i - 1] : undefined);
    }
  }

  project.current_step = "generate";
  project.status = "in_progress";
  project.updated_at = new Date().toISOString();
  writeDb(db);

  return NextResponse.json({ scenes, creditBalance: user.credit_balance });
}

export const POST = withAuthenticatedUser(POSTHandler);
