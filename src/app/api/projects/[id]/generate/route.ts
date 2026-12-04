import crypto from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { withAuthenticatedUser, type AuthenticatedUser } from "@/lib/api/auth";
import { getActiveUser, getOwnedProject, readDb, withUserStudioDatabase, writeDb } from "@/lib/db/store";
import { estimateProjectCredits } from "@/lib/credits/ledger";
import { enqueueSceneGenerationJobs } from "@/lib/jobs/scene-generation";
import type { SceneGenerationTaskPayload } from "@/lib/jobs/scene-generation-types";
import type { Scene } from "@/types/database";

export const runtime = "nodejs";

interface SceneSnapshot {
  id: string;
  status: Scene["status"];
  progress_text?: string | null;
  error_message?: string | null;
  generation_run_id?: string | null;
}

interface QueueState {
  payloads: SceneGenerationTaskPayload[];
  snapshots: SceneSnapshot[];
  runId?: string;
  projectSnapshot?: {
    status: "draft" | "in_progress" | "completed" | "archived";
    current_step: "setup" | "characters" | "story" | "scenes" | "generate" | "editor" | "export";
    updated_at: string;
    queued_at: string;
  };
}

async function POSTHandler(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
  authUser: AuthenticatedUser,
  state: QueueState,
) {
  const { id } = await params;
  const db = readDb();
  const project = getOwnedProject(db, authUser.id, id);
  if (!project) {
    return NextResponse.json({ error: { code: "NOT_FOUND", userMessage: "Project not found." } }, { status: 404 });
  }

  const scenes = db.scenes.filter((scene) => scene.project_id === id).sort((a, b) => a.position - b.position);
  if (scenes.length === 0) {
    return NextResponse.json(
      { error: { code: "NO_SCENES", userMessage: "Add scenes in Scene Builder before generating a video." } },
      { status: 400 },
    );
  }

  const candidates = scenes.filter((scene) => ["draft", "ready", "failed"].includes(scene.status));
  if (candidates.length === 0) {
    const active = scenes.some((scene) => scene.status === "queued" || scene.status === "generating");
    if (active) return NextResponse.json({ status: "already-running", sceneIds: scenes.map((scene) => scene.id) }, { status: 202 });
    return NextResponse.json(
      { error: { code: "NO_SCENES_TO_GENERATE", userMessage: "No scenes are ready. Resolve blocked scene issues or update the scene first." } },
      { status: 409 },
    );
  }

  if (!process.env.TRIGGER_SECRET_KEY) {
    return NextResponse.json(
      { error: { code: "GENERATION_NOT_CONFIGURED", userMessage: "Video generation is temporarily unavailable." } },
      { status: 503 },
    );
  }

  const user = getActiveUser(db, authUser.id);
  if (user.plan === "free") {
    return NextResponse.json(
      { error: { code: "UPGRADE_REQUIRED", userMessage: "Real AI video generation requires a Creator or Studio plan." } },
      { status: 403 },
    );
  }

  const estimate = estimateProjectCredits(candidates, "standard", user.plan);
  if (user.credit_balance < estimate.totalCredits) {
    return NextResponse.json(
      {
        error: {
          code: "INSUFFICIENT_CREDITS",
          userMessage: `This generation requires ${estimate.totalCredits} credits; your balance is ${user.credit_balance}.`,
        },
      },
      { status: 402 },
    );
  }

  const runId = crypto.randomUUID();
  state.runId = runId;
  const queuedAt = new Date().toISOString();
  state.projectSnapshot = {
    status: project.status,
    current_step: project.current_step,
    updated_at: project.updated_at,
    queued_at: queuedAt,
  };
  state.snapshots = candidates.map((scene) => ({
    id: scene.id,
    status: scene.status,
    progress_text: scene.progress_text,
    error_message: scene.error_message,
    generation_run_id: scene.generation_run_id,
  }));
  state.payloads = candidates.map((scene) => ({
    userId: authUser.id,
    projectId: id,
    sceneId: scene.id,
    runId: `${runId}:${scene.id}`,
  }));

  for (const scene of candidates) {
    scene.status = "queued";
    scene.generation_run_id = `${runId}:${scene.id}`;
    scene.progress_text = "Queued for AI video generation";
    scene.error_message = null;
    scene.updated_at = new Date().toISOString();
  }
  project.current_step = "generate";
  project.status = "in_progress";
  project.updated_at = queuedAt;
  writeDb(db);

  return NextResponse.json({ status: "queued", sceneIds: candidates.map((scene) => scene.id) }, { status: 202 });
}

export async function POST(request: NextRequest, context: { params: Promise<{ id: string }> }) {
  const state: QueueState = {
    payloads: [],
    snapshots: [],
  };
  const authenticatedHandler = withAuthenticatedUser<{ params: Promise<{ id: string }> }>(
    (req, routeContext, user) => POSTHandler(req, routeContext, user, state),
  );
  const response = await authenticatedHandler(request, context);
  if (!state.payloads.length || response.status !== 202) return response;

  try {
    await enqueueSceneGenerationJobs(state.payloads);
    return NextResponse.json(
      { status: "queued", sceneIds: state.payloads.map((payload) => payload.sceneId) },
      { status: 202 },
    );
  } catch (error) {
    if (state.runId) {
      try {
        await withUserStudioDatabase(state.payloads[0].userId, async () => {
          const db = readDb();
          for (const snapshot of state.snapshots) {
            const scene = db.scenes.find(
              (record) =>
                record.id === snapshot.id &&
                record.generation_run_id === `${state.runId}:${snapshot.id}`,
            );
            if (!scene) continue;
            scene.status = snapshot.status;
            scene.progress_text = snapshot.progress_text;
            scene.error_message = snapshot.error_message;
            scene.generation_run_id = snapshot.generation_run_id;
          }
          const project = db.projects.find(
            (record) =>
              record.id === state.payloads[0].projectId &&
              record.user_id === state.payloads[0].userId &&
              record.updated_at === state.projectSnapshot?.queued_at,
          );
          if (project && state.projectSnapshot) {
            project.status = state.projectSnapshot.status;
            project.current_step = state.projectSnapshot.current_step;
            project.updated_at = state.projectSnapshot.updated_at;
          }
          writeDb(db);
          return new Response(null, { status: 204 });
        });
      } catch {
        console.error("Could not restore queued scene states after enqueue failure", {
          projectId: state.payloads[0].projectId,
          userId: state.payloads[0].userId,
        });
      }
    }

    console.error("Could not enqueue scene generation", {
      projectId: state.payloads[0].projectId,
      userId: state.payloads[0].userId,
      errorName: error instanceof Error ? error.name : "UnknownError",
    });
    return NextResponse.json(
      { error: { code: "GENERATION_QUEUE_UNAVAILABLE", userMessage: "Video generation could not be queued. Please try again." } },
      { status: 503 },
    );
  }
}
