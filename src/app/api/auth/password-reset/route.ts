import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";

const PasswordResetSchema = z.object({ email: z.string().email() });

const GENERIC_RESET_RESPONSE = {
  message: "If an account exists for that email, password reset instructions will be sent.",
};

export async function POST(req: NextRequest) {
  const parsed = PasswordResetSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json(GENERIC_RESET_RESPONSE, { status: 202 });
  }

  try {
    const supabase = await createClient();
    const appUrl = process.env.NEXT_PUBLIC_APP_URL || req.nextUrl.origin;
    await supabase.auth.resetPasswordForEmail(parsed.data.email.trim().toLowerCase(), {
      redirectTo: new URL("/auth/callback?next=/auth/update-password", appUrl).toString(),
    });
  } catch {
    // Keep responses independent of account existence and provider errors.
  }

  return NextResponse.json(GENERIC_RESET_RESPONSE, { status: 202 });
}
