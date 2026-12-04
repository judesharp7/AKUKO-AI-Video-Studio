import { beforeEach, afterEach, describe, expect, it, vi } from "vitest";

const falMocks = vi.hoisted(() => ({
  submit: vi.fn(),
  status: vi.fn(),
  result: vi.fn(),
  cancel: vi.fn(),
}));

vi.mock("@fal-ai/client", () => ({
  createFalClient: () => ({
    queue: {
      submit: falMocks.submit,
      status: falMocks.status,
      result: falMocks.result,
      cancel: falMocks.cancel,
    },
  }),
}));

import { FalVideoProvider } from "./fal-video-provider";

describe("FalVideoProvider", () => {
  const originalKey = process.env.FAL_KEY;
  const originalApiKey = process.env.FAL_API_KEY;
  const originalModelId = process.env.FAL_VIDEO_MODEL_ID;

  beforeEach(() => {
    vi.clearAllMocks();
    process.env.FAL_KEY = "test-key-not-for-production";
    delete process.env.FAL_API_KEY;
    delete process.env.FAL_VIDEO_MODEL_ID;
  });

  afterEach(() => {
    if (originalKey === undefined) delete process.env.FAL_KEY;
    else process.env.FAL_KEY = originalKey;
    if (originalApiKey === undefined) delete process.env.FAL_API_KEY;
    else process.env.FAL_API_KEY = originalApiKey;
    if (originalModelId === undefined) delete process.env.FAL_VIDEO_MODEL_ID;
    else process.env.FAL_VIDEO_MODEL_ID = originalModelId;
  });

  it("submits a queued Kling request with a valid duration and safety enabled", async () => {
    falMocks.submit.mockResolvedValue({ request_id: "fal-request-123" });

    const result = await new FalVideoProvider().submitJob({
      prompt: "A fictional architect walks through a sunlit studio.",
      durationSeconds: 4.7,
      aspectRatio: "16:9",
      idempotencyKey: "scene-run-123",
    });

    expect(result.status).toBe("pending");
    expect(result.providerJobId).toBe("fal-request-123");
    expect(falMocks.submit).toHaveBeenCalledWith(
      "fal-ai/kling-video/v3/pro/text-to-video",
      {
        input: expect.objectContaining({
          duration: "5",
          aspect_ratio: "16:9",
          enable_safety_checker: true,
          generate_audio: true,
        }),
      },
    );
  });

  it("fails clearly without calling FAL when the server key is missing", async () => {
    delete process.env.FAL_KEY;

    const result = await new FalVideoProvider().submitJob({
      prompt: "A fictional architect walks through a sunlit studio.",
      durationSeconds: 5,
      aspectRatio: "16:9",
      idempotencyKey: "scene-run-456",
    });

    expect(result.status).toBe("failed");
    expect(result.errorClass).toBe("PROVIDER_UNAVAILABLE");
    expect(result.errorMessage).toContain("not configured");
    expect(falMocks.submit).not.toHaveBeenCalled();
  });

  it("maps completed queue results to a validated MP4 URL", async () => {
    falMocks.status.mockResolvedValue({ status: "COMPLETED" });
    falMocks.result.mockResolvedValue({
      data: {
        video: {
          url: "https://v3b.fal.media/files/demo/scene.mp4",
          file_size: 2048,
          content_type: "video/mp4",
        },
      },
    });

    const result = await new FalVideoProvider().checkStatus("fal-request-789", {
      endpointId: "fal-ai/kling-video/v3/pro/text-to-video",
    });

    expect(result.status).toBe("complete");
    expect(result.outputURL).toBe("https://v3b.fal.media/files/demo/scene.mp4");
    expect(result.metadata?.fileSize).toBe(2048);
    expect(falMocks.result).toHaveBeenCalledOnce();
  });

  it("does not accept an invalid provider result as a completed clip", async () => {
    falMocks.status.mockResolvedValue({ status: "COMPLETED" });
    falMocks.result.mockResolvedValue({ data: { video: { url: "not-a-url" } } });

    const result = await new FalVideoProvider().checkStatus("fal-request-invalid");

    expect(result.status).toBe("failed");
    expect(result.outputURL).toBeUndefined();
  });
});
