import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { verifyPaymentWebhookSignature } from "@/lib/security/webhook-signatures";
import { recordPaymentWebhook } from "@/lib/security/webhook-events";

const paymentEventSchema = z.object({
  id: z.string().min(1).max(200).optional(),
  eventId: z.string().min(1).max(200).optional(),
  event: z.string().max(100).optional(),
  type: z.string().max(100).optional(),
  data: z.object({
    id: z.union([z.string(), z.number()]).optional(),
    status: z.string().optional(),
  }).passthrough().optional(),
}).passthrough();

const providers = ["paystack", "stripe", "flutterwave"] as const;
type PaymentProvider = (typeof providers)[number];

function getSecret(provider: PaymentProvider): string | undefined {
  switch (provider) {
    case "paystack":
      return process.env.PAYSTACK_SECRET_KEY;
    case "stripe":
      return process.env.STRIPE_WEBHOOK_SECRET;
    case "flutterwave":
      return process.env.FLUTTERWAVE_WEBHOOK_SECRET;
  }
}

function identifyProvider(req: NextRequest): PaymentProvider | null {
  if (req.headers.has("x-paystack-signature")) return "paystack";
  if (req.headers.has("stripe-signature")) return "stripe";
  if (req.headers.has("verif-hash")) return "flutterwave";
  return null;
}

function getSignature(req: NextRequest, provider: PaymentProvider): string | null {
  switch (provider) {
    case "paystack":
      return req.headers.get("x-paystack-signature");
    case "stripe":
      return req.headers.get("stripe-signature");
    case "flutterwave":
      return req.headers.get("verif-hash");
  }
}

export async function POST(req: NextRequest) {
  const provider = identifyProvider(req);
  if (!provider || !providers.includes(provider)) {
    return NextResponse.json({ error: "Unsupported payment provider" }, { status: 400 });
  }

  const secret = getSecret(provider);
  if (!secret) {
    return NextResponse.json({ error: "Webhook verification is not configured" }, { status: 503 });
  }

  const rawBody = await req.text();
  if (!verifyPaymentWebhookSignature(provider, getSignature(req, provider), rawBody, secret)) {
    return NextResponse.json({ error: "Invalid webhook signature" }, { status: 401 });
  }

  let payload: z.infer<typeof paymentEventSchema>;
  try {
    payload = paymentEventSchema.parse(JSON.parse(rawBody));
  } catch {
    return NextResponse.json({ error: "Invalid payment event" }, { status: 400 });
  }

  const nestedId = payload.data?.id;
  const eventId =
    payload.id ??
    payload.eventId ??
    (typeof nestedId === "number" ? String(nestedId) : nestedId);
  if (!eventId || eventId.length > 200) {
    return NextResponse.json({ error: "Missing payment event id" }, { status: 400 });
  }

  const isSuccessfulPayment =
    (provider === "paystack" && payload.event === "charge.success") ||
    (provider === "stripe" &&
      (payload.type === "payment_intent.succeeded" ||
        payload.type === "checkout.session.completed")) ||
    (provider === "flutterwave" &&
      payload.event === "charge.completed" &&
      payload.data?.status === "successful");

  let recorded: "recorded" | "duplicate";
  try {
    recorded = await recordPaymentWebhook(provider, eventId);
  } catch {
    return NextResponse.json({ error: "Webhook event could not be recorded" }, { status: 503 });
  }
  if (recorded === "duplicate") {
    return NextResponse.json({ deduplicated: true, credited: false });
  }

  if (isSuccessfulPayment) {
    // This application has no server-created payment-intent record to reconcile
    // provider transaction references against. Never trust userId/credits in a
    // webhook payload to grant account credit.
    return NextResponse.json(
      {
        received: true,
        credited: false,
        reason: "No matching server-created payment intent exists",
      },
      { status: 202 }
    );
  }

  return NextResponse.json({ received: true, eventId });
}
