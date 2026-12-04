import fs from "fs";
import path from "path";
import crypto from "crypto";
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

const DATA_DIR = path.join(process.cwd(), ".akuko-data");
const DATA_FILE = path.join(DATA_DIR, "studio-db.json");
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

let memoryStore: StudioDatabase | null = null;

export function readDb(): StudioDatabase {
  if (memoryStore) return removeLegacyDemoData(memoryStore);

  try {
    if (fs.existsSync(DATA_FILE)) {
      const raw = fs.readFileSync(DATA_FILE, "utf-8");
      memoryStore = removeLegacyDemoData(JSON.parse(raw) as StudioDatabase);
      return memoryStore;
    }
  } catch {
    // Fall back to fresh store if read fails (e.g. read-only serverless fs)
  }

  memoryStore = createInitialData();
  writeDb(memoryStore);
  return memoryStore;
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
  memoryStore = db;
  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    fs.writeFileSync(DATA_FILE, JSON.stringify(db, null, 2), "utf-8");
  } catch {
    // In read-only serverless environments (like Vercel), keep in-memory store
  }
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

