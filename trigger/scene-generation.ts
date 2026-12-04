import { task, wait } from "@trigger.dev/sdk";
import crypto from "node:crypto";
import { appendLedger } from "@/lib/db/studio-core";
import { videoProvider } from "@/lib/providers";
import { runSceneGeneration } from "@/lib/workflow/pipeline";
import type { Take } from "@/types/database";
import { updateUserStudioState, uploadGeneratedSceneVideo } from "./db";
import { SCENE_GENERATION_TASK_ID, type SceneGenerationTaskPayload } from "@/lib/jobs/scene-generation-types";

const MAX_POLL_ATTEMPTS = 160;

interface PendingGeneration {
  take?: Take;
  alreadyComplete: boolean;
}

async function prepareScene(payload: SceneGenerationTaskPayload): Promise<PendingGeneration | null> {
  return updateUserStudioState(payload.userId, async (db) => {
    const project = db.projects.find(
      (record) => record.id === payload.projectId && record.user_id === payload.userId,
    );
    const scene = db.scenes.find(
      (record) => record.id === payload.sceneId && record.project_id === payload.projectId,
    );
    if (!project || !scene || scene.generation_run_id !== payload.runId) return null;

    const existing = db.takes.find(
      (take) => take.scene_id === scene.id && take.parameters?.generationRunId === payload.runId,
    );
    if (existing?.status === "complete") {
      return { take: existing, alreadyComplete: true };
    }
    if (existing?.provider_job_id) {
      return { take: existing, alreadyComplete: false };
    }

    const previousScene = db.scenes
      .filter((record) => record.project_id === payload.projectId)
      .sort((a, b) => a.position - b.position)
      .filter((record) => record.position < scene.position)
      .at(-1);

    const result = await runSceneGeneration(db, scene, payload.userId, previousScene, payload.runId);
    const take = result.takeId ? db.takes.find((record) => record.id === result.takeId) : undefined;
    if (!take?.provider_job_id) {
      return { take, alreadyComplete: true };
    }
    return { take, alreadyComplete: false };
  });
}

async function updateProviderStatus(
  payload: SceneGenerationTaskPayload,
  takeId: string,
  status: "pending" | "running",
) {
  await updateUserStudioState(payload.userId, (db) => {
    const scene = db.scenes.find(
      (record) =>
        record.id === payload.sceneId &&
        record.project_id === payload.projectId &&
        record.generation_run_id === payload.runId,
    );
    const take = db.takes.find((record) => record.id === takeId && record.scene_id === payload.sceneId);
    if (!scene || !take) return;
    take.status = status;
    scene.status = status === "pending" ? "queued" : "generating";
    scene.progress_text = status === "pending" ? "Waiting for video provider" : "Generating video";
    scene.updated_at = new Date().toISOString();
  });
}

async function failScene(
  payload: SceneGenerationTaskPayload,
  takeId: string | null,
  message: string,
) {
  await updateUserStudioState(payload.userId, (db) => {
    const scene = db.scenes.find(
      (record) =>
        record.id === payload.sceneId &&
        record.project_id === payload.projectId &&
        record.generation_run_id === payload.runId,
    );
    const take =
      (takeId && db.takes.find((record) => record.id === takeId && record.scene_id === payload.sceneId)) ||
      db.takes.find(
        (record) =>
          record.scene_id === payload.sceneId &&
          record.parameters?.generationRunId === payload.runId &&
          (record.status === "pending" || record.status === "running"),
      );
    if (!scene) return;

    if (take) {
      const parameters = take.parameters ?? {};
      if (parameters.refunded !== true) {
        const reservedCredits = Number(parameters.reservedCredits ?? 0);
        if (reservedCredits > 0) {
          appendLedger(db, {
            user_id: payload.userId,
            delta: reservedCredits,
            reason: "refund",
            project_id: payload.projectId,
            description: "Auto-refund for failed scene generation",
          });
        }
        take.parameters = { ...parameters, refunded: true };
      }

      take.status = "failed";
      take.error_class = "PROVIDER_UNAVAILABLE";
      take.error_message = message;
      take.completed_at = new Date().toISOString();
    }
    scene.status = "failed";
    scene.error_message = message;
    scene.progress_text = "Generation failed";
    scene.updated_at = new Date().toISOString();
  });
}

async function completeScene(
  payload: SceneGenerationTaskPayload,
  takeId: string,
  uploaded: { storageKey: string; sizeBytes: number; checksum: string },
) {
  await updateUserStudioState(payload.userId, (db) => {
    const scene = db.scenes.find(
      (record) =>
        record.id === payload.sceneId &&
        record.project_id === payload.projectId &&
        record.generation_run_id === payload.runId,
    );
    const take = db.takes.find((record) => record.id === takeId && record.scene_id === payload.sceneId);
    if (!scene || !take) return;

    const assetId = crypto.randomUUID();
    db.assets.unshift({
      id: assetId,
      user_id: payload.userId,
      type: "video",
      storage_key: uploaded.storageKey,
      mimetype: "video/mp4",
      size_bytes: uploaded.sizeBytes,
      duration_seconds: scene.duration_seconds,
      checksum: uploaded.checksum,
      created_at: new Date().toISOString(),
    });
    take.output_asset_id = assetId;
    take.output_url = uploaded.storageKey;
    take.status = "complete";
    take.completed_at = new Date().toISOString();
    scene.status = "complete";
    scene.selected_take_id = take.id;
    scene.preview_url = uploaded.storageKey;
    scene.progress_text = "Complete";
    scene.error_message = null;
    scene.updated_at = new Date().toISOString();
  });
}

export const sceneGenerationTask = task<
  typeof SCENE_GENERATION_TASK_ID,
  SceneGenerationTaskPayload,
  { status: "not-started" | "failed" | "complete"; sceneId: string }
>({
  id: SCENE_GENERATION_TASK_ID,
  maxDuration: 1800,
  concurrency: { perKey: 1 },
  retry: { maxAttempts: 3, minTimeoutInMs: 1_000, maxTimeoutInMs: 30_000, factor: 2, randomize: true },
  run: async (payload) => {
    console.info("Scene generation started", {
      userId: payload.userId,
      projectId: payload.projectId,
      sceneId: payload.sceneId,
      runId: payload.runId,
    });

    const pending = await prepareScene(payload);
    if (!pending) {
      return { status: "not-started" as const, sceneId: payload.sceneId };
    }
    if (pending.alreadyComplete) {
      return {
        status: pending.take?.status === "complete" ? "complete" as const : "not-started" as const,
        sceneId: payload.sceneId,
      };
    }
    if (!pending.take?.provider_job_id) return { status: "not-started" as const, sceneId: payload.sceneId };

    const take = pending.take;
    if (!take || !take.provider_job_id) return { status: "not-started" as const, sceneId: payload.sceneId };
    for (let attempt = 0; attempt < MAX_POLL_ATTEMPTS; attempt++) {
      const result = await videoProvider.checkStatus(take.provider_job_id, take.parameters ?? undefined);
      if (result.status === "pending" || result.status === "running") {
        await updateProviderStatus(payload, take.id, result.status);
        await wait.for({ seconds: 10 });
        continue;
      }

      if (result.status !== "complete" || !result.outputURL) {
        await failScene(
          payload,
          take.id,
          result.errorMessage || "The video provider could not complete this scene. Try again.",
        );
        return { status: "failed" as const, sceneId: payload.sceneId };
      }

      const uploaded = await uploadGeneratedSceneVideo({
        userId: payload.userId,
        projectId: payload.projectId,
        sceneId: payload.sceneId,
        takeId: take.id,
        outputUrl: result.outputURL,
        contentType: typeof result.metadata?.contentType === "string" ? result.metadata.contentType : undefined,
      });
      await completeScene(payload, take.id, uploaded);
      console.info("Scene upload finished", {
        userId: payload.userId,
        projectId: payload.projectId,
        sceneId: payload.sceneId,
        runId: payload.runId,
        sizeBytes: uploaded.sizeBytes,
        checksum: uploaded.checksum,
      });
      return { status: "complete" as const, sceneId: payload.sceneId };
    }

    await failScene(payload, take.id, "Video generation took too long. Any reserved credits were returned.");
    return { status: "failed" as const, sceneId: payload.sceneId };
  },
  onFailure: async ({ payload }) => {
    console.error("Scene generation task exhausted retries", {
      userId: payload.userId,
      projectId: payload.projectId,
      sceneId: payload.sceneId,
      runId: payload.runId,
    });
    await failScene(payload, null, "Video generation failed after several attempts. Any reserved credits were returned.");
  },
});
