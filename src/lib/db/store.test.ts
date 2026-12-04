import { beforeEach, describe, expect, it, vi } from "vitest";

const databaseMock = vi.hoisted(() => ({
  row: null as { state: unknown; revision: number } | null,
  selectedUserId: "",
  savedUserId: "",
  savedState: null as unknown,
  saveError: null as { code: string } | null,
}));

vi.mock("@/lib/supabase/admin", () => ({
  createAdminClient: () => ({
    from: () => ({
      select: () => ({
        eq: (_column: string, userId: string) => ({
          maybeSingle: async () => {
            databaseMock.selectedUserId = userId;
            return { data: databaseMock.row, error: null };
          },
        }),
      }),
    }),
    rpc: async (_name: string, args: { p_user_id: string; p_state: unknown }) => {
      databaseMock.savedUserId = args.p_user_id;
      databaseMock.savedState = args.p_state;
      return { data: 2, error: databaseMock.saveError };
    },
  }),
}));

import {
  readDb,
  StudioStoreError,
  withUserStudioDatabase,
  writeDb,
} from "@/lib/db/store";

describe("Postgres-backed user studio state", () => {
  beforeEach(() => {
    databaseMock.row = null;
    databaseMock.selectedUserId = "";
    databaseMock.savedUserId = "";
    databaseMock.savedState = null;
    databaseMock.saveError = null;
  });

  it("loads and saves only the authenticated user's state", async () => {
    const userId = "11111111-1111-4111-8111-111111111111";
    await withUserStudioDatabase(userId, async () => {
      const database = readDb();
      database.users.push({
        id: userId,
        email: "owner@example.test",
        plan: "free",
        credit_balance: 0,
        email_verified: true,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      });
      writeDb(database);
      return new Response(null, { status: 201 });
    });

    expect(databaseMock.selectedUserId).toBe(userId);
    expect(databaseMock.savedUserId).toBe(userId);
    expect(databaseMock.savedState).toMatchObject({
      users: [{ id: userId }],
      projects: [],
    });
  });

  it("refuses writes containing records owned by a different user", async () => {
    const userId = "11111111-1111-4111-8111-111111111111";
    await expect(
      withUserStudioDatabase(userId, async () => {
        const database = readDb();
        database.users.push({
          id: userId,
          email: "owner@example.test",
          plan: "free",
          credit_balance: 0,
          email_verified: true,
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString(),
        });
        database.projects.push({
          id: "foreign-project",
          user_id: "22222222-2222-4222-8222-222222222222",
          name: "Foreign",
          type: "story",
          aspect_ratio: "16:9",
          target_duration_seconds: 600,
          status: "draft",
          current_step: "setup",
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString(),
        });
        writeDb(database);
        return new Response(null, { status: 200 });
      }),
    ).rejects.toBeInstanceOf(StudioStoreError);

    expect(databaseMock.savedUserId).toBe("");
  });
});
