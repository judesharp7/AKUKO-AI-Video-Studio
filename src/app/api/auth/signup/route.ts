import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";

const SignupSchema = z.object({
  email: z.string().email(),
  name: z.string().trim().max(100).optional(),
  password: z.string().min(10),
});

const GENERIC_SIGNUP_RESPONSE = {
  message: "If your details can be used to create an account, you’ll receive next steps by email.",
};

export async function POST(req: NextRequest) {
  const parsed = SignupSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json(
      { error: { code: "INVALID_SIGNUP", userMessage: "Enter a valid email and a password of at least 10 characters." } },
      { status: 400 },
    );
  }

  try {
    const supabase = await createClient();
    const appUrl = process.env.NEXT_PUBLIC_APP_URL || req.nextUrl.origin;
    await supabase.auth.signUp({
      email: parsed.data.email.trim().toLowerCase(),
      password: parsed.data.password,
      options: {
        emailRedirectTo: new URL("/auth/callback?next=/dashboard", appUrl).toString(),
        data: { name: parsed.data.name?.trim() || undefined },
      },
    });
  } catch {
    // Keep signup responses independent of account existence and provider errors.
  }

  return NextResponse.json(GENERIC_SIGNUP_RESPONSE, { status: 202 });
}
