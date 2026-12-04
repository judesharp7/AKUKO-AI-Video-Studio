import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";

const SigninSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1),
});

export async function POST(req: NextRequest) {
  const parsed = SigninSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json(
      { error: { code: "INVALID_CREDENTIALS", userMessage: "Enter your email and password." } },
      { status: 400 },
    );
  }

  try {
    const supabase = await createClient();
    const { error } = await supabase.auth.signInWithPassword({
      email: parsed.data.email.trim().toLowerCase(),
      password: parsed.data.password,
    });
    if (!error) return NextResponse.json({ message: "Signed in." });
  } catch {
    // Return the same result for unknown users and invalid passwords.
  }

  return NextResponse.json(
    { error: { code: "INVALID_CREDENTIALS", userMessage: "Email or password is incorrect." } },
    { status: 401 },
  );
}
