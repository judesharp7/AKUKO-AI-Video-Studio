import { NextResponse, type NextRequest } from "next/server";
import type { User } from "@supabase/supabase-js";
import { createClient } from "@/lib/supabase/server";
import { ensureUserProfile, readDb, writeDb } from "@/lib/db/store";

export type AuthenticatedUser = User;

export async function getAuthenticatedUser(): Promise<User | null> {
  const supabase = await createClient();
  const { data, error } = await supabase.auth.getUser();
  return error ? null : data.user;
}

export function withAuthenticatedUser<Context>(
  handler: (request: NextRequest, context: Context, user: User) => Promise<Response>,
) {
  return async (request: NextRequest, context: Context): Promise<Response> => {
    const user = await getAuthenticatedUser();
    if (!user) {
      return NextResponse.json(
        { error: { code: "UNAUTHORIZED", userMessage: "Please sign in to continue." } },
        { status: 401 },
      );
    }

    const db = readDb();
    if (ensureUserProfile(db, user)) writeDb(db);
    return handler(request, context, user);
  };
}
