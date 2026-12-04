import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { verifyProviderWebhookSignature } from "@/lib/security/webhook-signatures";
import { createAdminClient } from "@/lib/supabase/admin";

const providerEventSchema = z.object({
  event_id: z.string().min(1).max(200),
  request_id: z.string().min(1).max(200).optional(),
  provider_job_id: z.string().min(1).max(200),
  status: z.enum(["complete", "failed", "blocked"]),
  output_url: z.string().url().max(2048).optional(),
});

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ provider: string }> }
) {
  const { provider } = await params;
  if (!/^[a-z0-9-]{1,40}$/.test(provider)) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  const secret = process.env.PROVIDER_WEBHOOK_SECRET;
  if (!secret) {
    return NextResponse.json({ error: "Webhook verification is not configured" }, { status: 503 });
  }

  const rawBody = await req.text();
  if (!verifyProviderWebhookSignature(
    provider,
    req.headers.get("x-akuko-provider-signature"),
    rawBody,
    secret
  )) {
    return NextResponse.json({ error: "Invalid webhook signature" }, { status: 401 });
  }

  let payload: z.infer<typeof providerEventSchema>;
  try {
    payload = providerEventSchema.parse(JSON.parse(rawBody));
  } catch {
    return NextResponse.json({ error: "Invalid provider event" }, { status: 400 });
  }

  if (payload.output_url) {
    const outputUrl = new URL(payload.output_url);
    if (outputUrl.protocol !== "https:" || outputUrl.username || outputUrl.password) {
      return NextResponse.json({ error: "Invalid output URL" }, { status: 400 });
    }
  }

  const admin = createAdminClient();
  const { data, error } = await admin.rpc("apply_provider_webhook", {
    p_provider: provider,
    p_event_id: payload.event_id,
    p_provider_job_id: payload.provider_job_id,
    p_status: payload.status,
    p_output_url: payload.output_url ?? null,
  });
  if (error) {
    return NextResponse.json({ error: "Provider event could not be processed" }, { status: 503 });
  }
  if (data === "not_found") {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }
  if (data === "duplicate") {
    return NextResponse.json({ deduplicated: true });
  }

  return NextResponse.json({ received: true });
}
