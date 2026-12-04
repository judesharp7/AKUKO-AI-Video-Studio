import { NextResponse, type NextRequest } from "next/server";
import type { User } from "@supabase/supabase-js";
import { createClient } from "@/lib/supabase/server";
import {
  ensureUserProfile,
  readDb,
  StudioStoreError,
  withUserStudioDatabase,
  writeDb,
} from "@/lib/db/store";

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

    try {
      return await withUserStudioDatabase(user.id, async () => {
        const db = readDb();
        if (ensureUserProfile(db, user)) writeDb(db);
        return handler(request, context, user);
      });
    } catch (error) {
      if (!(error instanceof StudioStoreError)) throw error;
      return NextResponse.json(
        {
          error: {
            code: error.status === 409 ? "DATA_CONFLICT" : "DATA_STORE_UNAVAILABLE",
            userMessage:
              error.status === 404
                ? "The requested record was not found."
                : error.status === 409
                  ? error.message
                  : "Your data could not be saved right now.",
          },
        },
        { status: error.status },
      );
    }
  };
}
