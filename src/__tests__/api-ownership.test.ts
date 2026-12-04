import { beforeEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";
import { GET as getProject, PATCH as patchProject, DELETE as deleteProject } from "@/app/api/projects/[id]/route";
import { GET as downloadExport } from "@/app/api/projects/[id]/export/[exportId]/download/route";

const state = vi.hoisted(() => ({
  userId: "user-a",
  db: {
    users: [{ id: "user-a", email: "a@example.test" }],
    projects: [{ id: "project-b", user_id: "user-b", name: "Private project" }],
    scenes: [],
    scripts: [],
    timelines: [],
    subtitles: [],
    exports: [{ id: "export-b", project_id: "project-b", download_url: "https://example.test/video.mp4" }],
  },
}));

vi.mock("@/lib/supabase/server", () => ({
  createClient: vi.fn(async () => ({
    auth: {
      getUser: vi.fn(async () => ({
        data: { user: { id: state.userId, email: `${state.userId}@example.test` } },
        error: null,
      })),
    },
  })),
}));

vi.mock("@/lib/db/store", () => ({
  readDb: () => state.db,
  writeDb: vi.fn(),
  ensureUserProfile: () => false,
  getActiveUser: (_db: unknown, userId: string) => state.db.users.find((user) => user.id === userId),
  getOwnedProject: (_db: unknown, userId: string, projectId: string) =>
    state.db.projects.find((project) => project.id === projectId && project.user_id === userId),
  getOwnedExport: (_db: unknown, userId: string, projectId: string, exportId: string) => {
    const project = state.db.projects.find((record) => record.id === projectId && record.user_id === userId);
    return project && state.db.exports.find((record) => record.id === exportId && record.project_id === projectId);
  },
}));

const request = (url: string, method: string, body?: string) =>
  new NextRequest(url, {
    method,
    headers: body ? { "content-type": "application/json" } : undefined,
    body,
  });

describe("API ownership enforcement", () => {
  beforeEach(() => {
    state.userId = "user-a";
    state.db.projects = [{ id: "project-b", user_id: "user-b", name: "Private project" }];
    state.db.exports = [{ id: "export-b", project_id: "project-b", download_url: "https://example.test/video.mp4" }];
  });

  it("returns 404 for another user's project read, update, and delete attempts", async () => {
    const context = { params: Promise.resolve({ id: "project-b" }) };
    const getResponse = await getProject(request("https://akuko.test/api/projects/project-b", "GET"), context);
    const patchResponse = await patchProject(
      request("https://akuko.test/api/projects/project-b", "PATCH", JSON.stringify({ name: "Hijacked" })),
      context,
    );
    const deleteResponse = await deleteProject(
      request("https://akuko.test/api/projects/project-b", "DELETE"),
      context,
    );

    expect(getResponse.status).toBe(404);
    expect(patchResponse.status).toBe(404);
    expect(deleteResponse.status).toBe(404);
    expect(state.db.projects[0]).toMatchObject({ user_id: "user-b", name: "Private project" });
  });

  it("returns 404 rather than issuing a download for another user's export", async () => {
    const response = await downloadExport(
      request("https://akuko.test/api/projects/project-b/export/export-b/download", "GET"),
      { params: Promise.resolve({ id: "project-b", exportId: "export-b" }) },
    );

    expect(response.status).toBe(404);
  });
});
