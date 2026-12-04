import { createFalClient } from "@fal-ai/client";
import { z } from "zod";
import type { ProviderJobResult, VideoGenerationInput, VideoProvider } from "./types";
import { moderatePrompt } from "./moderation";

const MODEL_ID = "fal-ai/kling-video/v3/pro/text-to-video";
const videoResultSchema = z.object({
  video: z.object({
    url: z.string().url(),
    file_size: z.number().int().nonnegative().optional(),
    content_type: z.string().optional(),
  }),
});
const durationSchema = z.enum(["3", "4", "5", "6", "7", "8", "9", "10", "11", "12", "13", "14", "15"]);

function unavailableResult(providerJobId: string): ProviderJobResult {
  return {
    status: "failed",
    billedCost: null,
    providerJobId,
    errorClass: "PROVIDER_UNAVAILABLE",
    errorMessage: "AI video generation is not configured. Please contact support.",
  };
}

export class FalVideoProvider implements VideoProvider {
  async submitJob(input: VideoGenerationInput): Promise<ProviderJobResult> {
    const moderation = moderatePrompt(input.prompt);
    if (!moderation.allowed) {
      return {
        status: "blocked",
        billedCost: null,
        providerJobId: `blocked_${input.idempotencyKey}`,
        errorClass: "CONTENT_MODERATION",
        errorMessage: moderation.userMessage,
      };
    }

    const key = process.env.FAL_KEY || process.env.FAL_API_KEY;
    if (!key) return unavailableResult(`unconfigured_${input.idempotencyKey}`);

    const duration = durationSchema.parse(
      String(Math.max(3, Math.min(15, Math.round(input.durationSeconds)))),
    );
    const fal = createFalClient({ credentials: key });
    const queued = await fal.queue.submit(MODEL_ID, {
      input: {
        prompt: input.prompt,
        duration,
        aspect_ratio: input.aspectRatio,
        enable_safety_checker: true,
        generate_audio: true,
      },
    });

    return {
      status: "pending",
      billedCost: null,
      providerJobId: queued.request_id,
      metadata: {
        endpointId: MODEL_ID,
        durationSeconds: Number(duration),
        aspectRatio: input.aspectRatio,
        idempotencyKey: input.idempotencyKey,
      },
    };
  }

  async checkStatus(providerJobId: string, metadata?: Record<string, unknown>): Promise<ProviderJobResult> {
    const key = process.env.FAL_KEY || process.env.FAL_API_KEY;
    if (!key) return unavailableResult(providerJobId);
    if (providerJobId.startsWith("unconfigured_")) return unavailableResult(providerJobId);

    const modelId = typeof metadata?.endpointId === "string" ? metadata.endpointId : MODEL_ID;
    const fal = createFalClient({ credentials: key });
    const status = await fal.queue.status(modelId, { requestId: providerJobId });

    if (status.status === "IN_QUEUE") {
      return { status: "pending", billedCost: null, providerJobId, metadata };
    }
    if (status.status === "IN_PROGRESS") {
      return { status: "running", billedCost: null, providerJobId, metadata };
    }

    const result = await fal.queue.result(modelId, { requestId: providerJobId });
    const parsed = videoResultSchema.safeParse(result.data);
    if (!parsed.success) {
      return {
        status: "failed",
        billedCost: null,
        providerJobId,
        errorClass: "VALIDATION_ERROR",
        errorMessage: "The video provider returned an unsupported result.",
      };
    }

    return {
      status: "complete",
      outputURL: parsed.data.video.url,
      billedCost: null,
      providerJobId,
      metadata: {
        ...metadata,
        fileSize: parsed.data.video.file_size,
        contentType: parsed.data.video.content_type,
      },
    };
  }

  async cancelJob(providerJobId: string): Promise<{ cancelled: boolean }> {
    const key = process.env.FAL_KEY || process.env.FAL_API_KEY;
    if (!key || providerJobId.startsWith("unconfigured_")) return { cancelled: false };
    await createFalClient({ credentials: key }).queue.cancel(MODEL_ID, { requestId: providerJobId });
    return { cancelled: true };
  }
}
