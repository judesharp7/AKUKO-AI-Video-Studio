import { describe, expect, it, vi } from "vitest";
import { runSceneGeneration } from "./pipeline";
import type { StudioDatabase } from "@/lib/db/studio-core";
import { videoProvider } from "@/lib/providers";

describe("runSceneGeneration", () => {
  it("does not submit paid FAL jobs for Free users", async () => {
    const db: StudioDatabase = {
      users: [
        {
          id: "free-user",
          email: "creator@example.test",
          plan: "free",
          credit_balance: 0,
          email_verified: true,
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString(),
        },
      ],
      credit_ledger: [],
      projects: [
        {
          id: "project-1",
          user_id: "free-user",
          name: "Test Project",
          type: "story",
          aspect_ratio: "16:9",
          target_duration_seconds: 30,
          status: "draft",
          current_step: "generate",
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString(),
        },
      ],
      characters: [],
      scripts: [],
      scenes: [],
      takes: [],
      assets: [],
      timelines: [],
      subtitles: [],
      exports: [],
      processedWebhooks: [],
    };
    const scene = {
      id: "scene-1",
      project_id: "project-1",
      position: 1000,
      duration_seconds: 5,
      character_ids: [],
      action: "A fictional architect enters a bright studio.",
      dialogue: "",
      camera: "Wide shot",
      mood: "Hopeful",
      visual_prompt: "A fictional architect enters a bright studio.",
      status: "ready" as const,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    };
    const submitSpy = vi.spyOn(videoProvider, "submitJob");

    try {
      const result = await runSceneGeneration(db, scene, "free-user");

      expect(result.scene.status).toBe("blocked");
      expect(result.scene.error_message).toContain("Creator or Studio");
      expect(submitSpy).not.toHaveBeenCalled();
      expect(db.takes).toHaveLength(0);
      expect(db.credit_ledger).toHaveLength(0);
    } finally {
      submitSpy.mockRestore();
    }
  });
});
