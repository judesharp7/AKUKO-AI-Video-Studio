import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { withAuthenticatedUser } from "@/lib/api/auth";
import { createClient } from "@/lib/supabase/server";

const UpdatePasswordSchema = z.object({ password: z.string().min(10) }).strict();

async function POSTHandler(req: NextRequest) {
  const parsed = UpdatePasswordSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json(
      { error: { code: "INVALID_PASSWORD", userMessage: "Password must be at least 10 characters." } },
      { status: 400 },
    );
  }

  const supabase = await createClient();
  const { error } = await supabase.auth.updateUser({ password: parsed.data.password });
  if (error) {
    return NextResponse.json(
      { error: { code: "PASSWORD_UPDATE_FAILED", userMessage: "Unable to update password. Request a new reset link and try again." } },
      { status: 400 },
    );
  }

  return NextResponse.json({ message: "Password updated." });
}

export const POST = withAuthenticatedUser(POSTHandler);
