import "server-only";
import { AsyncLocalStorage } from "node:async_hooks";
import crypto from "crypto";
import { createAdminClient } from "@/lib/supabase/admin";
import type {
  Asset,
  Character,
  CreditLedgerEntry,
  ExportRecord,
  Project,
  Scene,
  ScriptRecord,
  SubtitleRecord,
  Take,
  TimelineRecord,
  UserProfile,
} from "@/types/database";

export interface StudioDatabase {
  users: UserProfile[];
  credit_ledger: CreditLedgerEntry[];
  projects: Project[];
  characters: Character[];
  scripts: ScriptRecord[];
  scenes: Scene[];
  takes: Take[];
  assets: Asset[];
  timelines: TimelineRecord[];
  subtitles: SubtitleRecord[];
  exports: ExportRecord[];
  processedWebhooks: string[];
}

const LEGACY_DEMO_USER_ID = "00000000-0000-4000-8000-000000000001";

function createInitialData(): StudioDatabase {
  return {
    users: [],
    credit_ledger: [],
    projects: [],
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
}

interface StudioDatabaseContext {
  userId: string;
  database: StudioDatabase;
  revision: number | null;
  dirty: boolean;
}

export class StudioStoreError extends Error {
  constructor(
    message: string,
    readonly status: number,
  ) {
    super(message);
    this.name = "StudioStoreError";
  }
}

const requestDatabase = new AsyncLocalStorage<StudioDatabaseContext>();
let testDatabase: StudioDatabase | null = null;

export function readDb(): StudioDatabase {
  const context = requestDatabase.getStore();
  if (context) return context.database;
  if (process.env.NODE_ENV === "test") {
    testDatabase ??= createInitialData();
    return testDatabase;
  }
  throw new StudioStoreError("User data scope is not initialized.", 500);
}

function removeLegacyDemoData(db: StudioDatabase): StudioDatabase {
  const demoUsers = new Set([LEGACY_DEMO_USER_ID]);
  const demoProjects = new Set(
    db.projects.filter((project) => demoUsers.has(project.user_id)).map((project) => project.id),
  );
  if (
    !db.users.some((user) => demoUsers.has(user.id)) &&
    demoProjects.size === 0
  ) {
    return db;
  }

  db.users = db.users.filter((user) => !demoUsers.has(user.id));
  db.credit_ledger = db.credit_ledger.filter((entry) => !demoUsers.has(entry.user_id));
  db.projects = db.projects.filter((project) => !demoProjects.has(project.id));
  db.characters = db.characters.filter((character) => !demoUsers.has(character.user_id));
  db.assets = db.assets.filter((asset) => !demoUsers.has(asset.user_id));
  db.scenes = db.scenes.filter((scene) => !demoProjects.has(scene.project_id));
  db.scripts = db.scripts.filter((script) => !demoProjects.has(script.project_id));
  db.timelines = db.timelines.filter((timeline) => !demoProjects.has(timeline.project_id));
  db.subtitles = db.subtitles.filter((subtitle) => !demoProjects.has(subtitle.project_id));
  db.exports = db.exports.filter((record) => !demoProjects.has(record.project_id));
  const demoSceneIds = new Set(db.scenes.filter((scene) => !demoProjects.has(scene.project_id)).map((scene) => scene.id));
  db.takes = db.takes.filter((take) => demoSceneIds.has(take.scene_id));
  return db;
}

export function writeDb(db: StudioDatabase): void {
  const context = requestDatabase.getStore();
  if (!context) {
    if (process.env.NODE_ENV === "test") {
      testDatabase = db;
      return;
    }
    throw new StudioStoreError("User data scope is not initialized.", 500);
  }

  assertDatabaseOwner(db, context.userId);
  context.database = db;
  context.dirty = true;
}

function assertDatabaseOwner(db: StudioDatabase, userId: string, status = 404): void {
  const projectIds = new Set(db.projects.map((project) => project.id));
  const sceneIds = new Set(db.scenes.map((scene) => scene.id));
  const userOwned = [
    ...db.users.map((user) => user.id),
    ...db.projects.map((project) => project.user_id),
    ...db.characters.map((character) => character.user_id),
    ...db.assets.map((asset) => asset.user_id),
    ...db.credit_ledger.map((entry) => entry.user_id),
  ];

  if (
    userOwned.some((recordOwnerId) => recordOwnerId !== userId) ||
    [...db.scenes, ...db.scripts, ...db.timelines, ...db.subtitles, ...db.exports].some(
      (record) => !projectIds.has(record.project_id),
    ) ||
    db.takes.some((take) => !sceneIds.has(take.scene_id))
  ) {
    throw new StudioStoreError("User data failed ownership validation.", status);
  }
}

export async function loadStudioDatabaseForUser(userId: string): Promise<{
  database: StudioDatabase;
  revision: number | null;
}> {
  const admin = createAdminClient();
  const { data, error } = await admin
    .from("user_studio_state")
    .select("state, revision")
    .eq("user_id", userId)
    .maybeSingle();

  if (error) {
    throw new StudioStoreError("Unable to load user data from Postgres.", 503);
  }

  const database = data ? validateStudioDatabase(data.state) : createInitialData();
  assertDatabaseOwner(database, userId, 500);
  return {
    database: removeLegacyDemoData(database),
    revision: data ? Number(data.revision) : null,
  };
}

function validateStudioDatabase(value: unknown): StudioDatabase {
  if (!value || typeof value !== "object") {
    throw new StudioStoreError("Stored user data is invalid.", 500);
  }
  const state = value as Partial<StudioDatabase>;
  const arrays: (keyof StudioDatabase)[] = [
    "users",
    "credit_ledger",
    "projects",
    "characters",
    "scripts",
    "scenes",
    "takes",
    "assets",
    "timelines",
    "subtitles",
    "exports",
    "processedWebhooks",
  ];
  if (arrays.some((key) => !Array.isArray(state[key]))) {
    throw new StudioStoreError("Stored user data has an invalid shape.", 500);
  }
  return state as StudioDatabase;
}

export class StudioStoreConflictError extends StudioStoreError {
  constructor() {
    super("User data changed during this request. Please retry.", 409);
    this.name = "StudioStoreConflictError";
  }
}

export async function withUserStudioDatabase<T extends Response>(
  userId: string,
  handler: () => Promise<T>,
): Promise<T> {
  const { database, revision } = await loadStudioDatabaseForUser(userId);
  const context: StudioDatabaseContext = {
    userId,
    database,
    revision,
    dirty: false,
  };

  return requestDatabase.run(context, async () => {
    const response = await handler();
    if (context.dirty && response.ok) {
      const admin = createAdminClient();
      const { data, error } = await admin.rpc("save_user_studio_state", {
        p_user_id: userId,
        p_state: context.database,
        p_expected_revision: context.revision,
      });

      if (error) {
        if (error.code === "40001") throw new StudioStoreConflictError();
        throw new StudioStoreError("Unable to save user data to Postgres.", 503);
      }
      context.revision = Number(data);
    }
    return response;
  });
}

export function ensureUserProfile(
  db: StudioDatabase,
  user: {
    id: string;
    email?: string | null;
    email_confirmed_at?: string | null;
    user_metadata?: Record<string, unknown>;
  },
): boolean {
  if (db.users.some((profile) => profile.id === user.id)) return false;
  const now = new Date().toISOString();
  const metadataName = user.user_metadata?.name;
  db.users.unshift({
    id: user.id,
    email: user.email ?? "",
    name: typeof metadataName === "string" ? metadataName : undefined,
    plan: "free",
    credit_balance: 0,
    email_verified: Boolean(user.email_confirmed_at),
    created_at: now,
    updated_at: now,
  });
  return true;
}

export function getActiveUser(db: StudioDatabase, userId: string): UserProfile {
  const user = db.users.find((profile) => profile.id === userId);
  if (!user) throw new Error("Authenticated user profile is not initialized.");
  return user;
}

export function getOwnedProject(db: StudioDatabase, userId: string, projectId: string) {
  return db.projects.find((project) => project.id === projectId && project.user_id === userId);
}

export function getOwnedCharacter(db: StudioDatabase, userId: string, characterId: string) {
  return db.characters.find((character) => character.id === characterId && character.user_id === userId);
}

export function getOwnedScene(db: StudioDatabase, userId: string, sceneId: string) {
  const scene = db.scenes.find((item) => item.id === sceneId);
  if (!scene || !getOwnedProject(db, userId, scene.project_id)) return undefined;
  return scene;
}

export function getOwnedExport(db: StudioDatabase, userId: string, projectId: string, exportId: string) {
  if (!getOwnedProject(db, userId, projectId)) return undefined;
  return db.exports.find((record) => record.id === exportId && record.project_id === projectId);
}

export function appendLedger(
  db: StudioDatabase,
  entry: Omit<CreditLedgerEntry, "id" | "created_at">
): CreditLedgerEntry {
  const user = getActiveUser(db, entry.user_id);
  user.credit_balance = Number((user.credit_balance + entry.delta).toFixed(2));
  user.updated_at = new Date().toISOString();

  const full: CreditLedgerEntry = {
    ...entry,
    id: crypto.randomUUID(),
    created_at: new Date().toISOString(),
  };
  db.credit_ledger.unshift(full);
  return full;
}

