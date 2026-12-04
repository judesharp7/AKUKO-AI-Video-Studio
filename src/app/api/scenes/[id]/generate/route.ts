import crypto from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { withAuthenticatedUser, type AuthenticatedUser } from "@/lib/api/auth";
import { getActiveUser, getOwnedScene, readDb, withUserStudioDatabase, writeDb } from "@/lib/db/store";
import { estimateSceneCredits } from "@/lib/credits/ledger";
import { enqueueSceneGenerationJobs } from "@/lib/jobs/scene-generation";
import type { SceneGenerationTaskPayload } from "@/lib/jobs/scene-generation-types";
import type { Scene } from "@/types/database";

export const runtime = "nodejs";

interface SceneSnapshot {
  status: Scene["status"];
  progress_text?: string | null;
  error_message?: string | null;
  generation_run_id?: string | null;
}

async function POSTHandler(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
  authUser: AuthenticatedUser,
  state: { payload?: SceneGenerationTaskPayload; snapshot?: SceneSnapshot },
) {
  const { id } = await params;
  const db = readDb();
  const scene = getOwnedScene(db, authUser.id, id);
  if (!scene) {
    return NextResponse.json({ error: { code: "NOT_FOUND", userMessage: "Scene not found." } }, { status: 404 });
  }

  if (scene.status === "queued" || scene.status === "generating") {
    return NextResponse.json({ status: "already-running", sceneId: scene.id }, { status: 202 });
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
  const estimate = estimateSceneCredits(scene.duration_seconds, "standard", user.plan);
  if (user.credit_balance < estimate.credits) {
    return NextResponse.json(
      {
        error: {
          code: "INSUFFICIENT_CREDITS",
          userMessage: `This scene requires ${estimate.credits} credits; your balance is ${user.credit_balance}.`,
        },
      },
      { status: 402 },
    );
  }

  const runId = crypto.randomUUID();
  state.snapshot = {
    status: scene.status,
    progress_text: scene.progress_text,
    error_message: scene.error_message,
    generation_run_id: scene.generation_run_id,
  };
  state.payload = { userId: authUser.id, projectId: scene.project_id, sceneId: scene.id, runId };
  scene.status = "queued";
  scene.generation_run_id = runId;
  scene.progress_text = "Queued for AI video generation";
  scene.error_message = null;
  scene.updated_at = new Date().toISOString();
  writeDb(db);

  return NextResponse.json({ status: "queued", sceneId: scene.id }, { status: 202 });
}

export async function POST(request: NextRequest, context: { params: Promise<{ id: string }> }) {
  const state: { payload?: SceneGenerationTaskPayload; snapshot?: SceneSnapshot } = {};
  const authenticatedHandler = withAuthenticatedUser<{ params: Promise<{ id: string }> }>(
    (req, routeContext, user) => POSTHandler(req, routeContext, user, state),
  );
  const response = await authenticatedHandler(request, context);
  if (!state.payload || response.status !== 202) return response;

  try {
    await enqueueSceneGenerationJobs([state.payload]);
    return NextResponse.json({ status: "queued", sceneId: state.payload.sceneId }, { status: 202 });
  } catch (error) {
    try {
      await withUserStudioDatabase(state.payload.userId, async () => {
        const db = readDb();
        const scene = db.scenes.find(
          (record) => record.id === state.payload?.sceneId && record.generation_run_id === state.payload.runId,
        );
        if (scene && state.snapshot) {
          scene.status = state.snapshot.status;
          scene.progress_text = state.snapshot.progress_text;
          scene.error_message = state.snapshot.error_message;
          scene.generation_run_id = state.snapshot.generation_run_id;
          writeDb(db);
        }
        return new Response(null, { status: 204 });
      });
    } catch {
      console.error("Could not restore a scene after enqueue failure", {
        projectId: state.payload.projectId,
        userId: state.payload.userId,
        sceneId: state.payload.sceneId,
      });
    }

    console.error("Could not enqueue scene generation", {
      projectId: state.payload.projectId,
      userId: state.payload.userId,
      sceneId: state.payload.sceneId,
      errorName: error instanceof Error ? error.name : "UnknownError",
    });
    return NextResponse.json(
      { error: { code: "GENERATION_QUEUE_UNAVAILABLE", userMessage: "Video generation could not be queued. Please try again." } },
      { status: 503 },
    );
  }
}
