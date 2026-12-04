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

export function getActiveUser(db: StudioDatabase, userId: string): UserProfile {
  const user = db.users.find((profile) => profile.id === userId);
  if (!user) throw new Error("Authenticated user profile is not initialized.");
  return user;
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
