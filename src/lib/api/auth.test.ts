import { beforeEach, describe, expect, it, vi } from "vitest";
import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { getOwnedProject } from "@/lib/db/store";
import { withAuthenticatedUser } from "@/lib/api/auth";

vi.mock("@/lib/supabase/server", () => ({ createClient: vi.fn() }));

describe("API authentication and ownership", () => {
  beforeEach(() => {
    vi.mocked(createClient).mockResolvedValue({
      auth: {
        getUser: vi.fn().mockResolvedValue({ data: { user: null }, error: null }),
      },
    } as unknown as Awaited<ReturnType<typeof createClient>>);
  });

  it("rejects requests without a verified Supabase user", async () => {
    const handler = vi.fn(async () => NextResponse.json({ ok: true }));
    const route = withAuthenticatedUser(handler);

    const response = await route(new NextRequest("https://akuko.test/api/projects"), {
      params: Promise.resolve({}),
    });

    expect(response.status).toBe(401);
    expect(handler).not.toHaveBeenCalled();
  });

  it("does not resolve a project belonging to another user", () => {
    const project = {
      id: "private-project",
      user_id: "owner-user",
      name: "Private",
      type: "story" as const,
      aspect_ratio: "16:9" as const,
      target_duration_seconds: 600,
      status: "draft" as const,
      current_step: "setup" as const,
      created_at: "",
      updated_at: "",
    };

    expect(getOwnedProject({ projects: [project] } as never, "different-user", project.id)).toBeUndefined();
  });
});
