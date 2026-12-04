import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { readDb, writeDb } from "@/lib/db/store";
import { verifyProviderWebhookSignature } from "@/lib/security/webhook-signatures";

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

  const db = readDb();
  const dedupeKey = `provider:${provider}:${payload.event_id}`;
  if (db.processedWebhooks.includes(dedupeKey)) {
    return NextResponse.json({ deduplicated: true });
  }

  const take = db.takes.find(
    (candidate) =>
      candidate.provider_job_id === payload.provider_job_id &&
      candidate.provider === provider
  );
  if (!take) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  db.processedWebhooks.push(dedupeKey);
  take.status = payload.status;
  if (payload.output_url) take.output_url = payload.output_url;
  take.completed_at = new Date().toISOString();
  writeDb(db);

  return NextResponse.json({ received: true });
}
