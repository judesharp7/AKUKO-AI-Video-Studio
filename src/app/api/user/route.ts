import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { withAuthenticatedUser, type AuthenticatedUser } from "@/lib/api/auth";
import { getActiveUser, readDb, writeDb } from "@/lib/db/store";

async function GETHandler(_req: NextRequest, _context: { params: Promise<Record<string, never>> }, authUser: AuthenticatedUser) {
  const db = readDb();
  const user = getActiveUser(db, authUser.id);
  const ledger = db.credit_ledger.filter((entry) => entry.user_id === authUser.id).slice(0, 25);
  return NextResponse.json({ user, ledger });
}

async function POSTHandler(req: NextRequest, _context: { params: Promise<Record<string, never>> }, authUser: AuthenticatedUser) {
  const parsed = z.object({ name: z.string().trim().min(1).max(100) }).strict()
    .safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json(
      { error: { code: "VALIDATION_ERROR", userMessage: "Only a valid profile name can be updated." } },
      { status: 400 },
    );
  }

  const db = readDb();
  const user = getActiveUser(db, authUser.id);
  user.name = parsed.data.name;
  user.updated_at = new Date().toISOString();
  writeDb(db);
  return NextResponse.json({ user });
}

export const GET = withAuthenticatedUser(GETHandler);
export const POST = withAuthenticatedUser(POSTHandler);
