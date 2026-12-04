import "server-only";
import { tasks } from "@trigger.dev/sdk";
import type { sceneGenerationTask } from "../../../trigger/scene-generation";
import {
  SCENE_GENERATION_TASK_ID,
  type SceneGenerationTaskPayload,
} from "./scene-generation-types";

export async function enqueueSceneGenerationJobs(payloads: SceneGenerationTaskPayload[]) {
  if (!process.env.TRIGGER_SECRET_KEY) {
    throw new Error("Trigger.dev is not configured.");
  }

  if (payloads.length === 1) {
    const [payload] = payloads;
    return tasks.trigger<typeof sceneGenerationTask>(SCENE_GENERATION_TASK_ID, payload, {
      idempotencyKey: payload.runId,
      concurrencyKey: payload.userId,
    });
  }

  return tasks.batchTrigger<typeof sceneGenerationTask>(
    SCENE_GENERATION_TASK_ID,
    payloads.map((payload) => ({
      payload,
      options: {
        idempotencyKey: payload.runId,
        concurrencyKey: payload.userId,
      },
    })),
  );
}
