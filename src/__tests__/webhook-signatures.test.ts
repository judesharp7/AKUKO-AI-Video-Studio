import { createHmac } from "node:crypto";
import { NextRequest } from "next/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { POST as handlePaymentWebhook } from "@/app/api/webhooks/payment/route";
import { POST as handleProviderWebhook } from "@/app/api/webhooks/provider/[provider]/route";
import {
  verifyPaymentWebhookSignature,
  verifyProviderWebhookSignature,
} from "@/lib/security/webhook-signatures";

const secret = "test-webhook-secret";
const body = '{"event":"test"}';
const { mockDb, mockEvents } = vi.hoisted(() => ({
  mockDb: {
    processedWebhooks: [] as string[],
    takes: [] as Array<{
      provider_job_id: string;
      provider: string;
      status: string;
      output_url?: string;
      completed_at?: string;
    }>,
  },
  mockEvents: {
    paymentEvents: new Set<string>(),
    providerResult: "received" as string,
    providerError: null as { code: string } | null,
  },
}));

vi.mock("@/lib/db/store", () => ({
  readDb: () => mockDb,
  writeDb: vi.fn(),
}));
vi.mock("@/lib/supabase/admin", () => ({
  createAdminClient: () => ({
    from: () => ({
      insert: async (event: { provider: string; event_id: string }) => {
        const key = `${event.provider}:${event.event_id}`;
        if (mockEvents.paymentEvents.has(key)) return { error: { code: "23505" } };
        mockEvents.paymentEvents.add(key);
        return { error: null };
      },
    }),
    rpc: async () => ({ data: mockEvents.providerResult, error: mockEvents.providerError }),
  }),
}));

beforeEach(() => {
  mockDb.processedWebhooks.length = 0;
  mockDb.takes.length = 0;
  mockEvents.paymentEvents.clear();
  mockEvents.providerResult = "received";
  mockEvents.providerError = null;
});
afterEach(() => {
  vi.unstubAllEnvs();
});

describe("webhook signature verification", () => {
  it("verifies Paystack and Flutterwave signatures", () => {
    const paystack = createHmac("sha512", secret).update(body).digest("hex");
    expect(verifyPaymentWebhookSignature("paystack", paystack, body, secret)).toBe(true);
    expect(verifyPaymentWebhookSignature("paystack", paystack, `${body} `, secret)).toBe(false);
    expect(verifyPaymentWebhookSignature("flutterwave", secret, body, secret)).toBe(true);
    expect(verifyPaymentWebhookSignature("flutterwave", "wrong", body, secret)).toBe(false);
  });

  it("verifies a recent Stripe signature and rejects stale timestamps", () => {
    const now = 1_800_000_000_000;
    const timestamp = Math.floor(now / 1000);
    const signature = createHmac("sha256", secret)
      .update(`${timestamp}.${body}`)
      .digest("hex");

    expect(
      verifyPaymentWebhookSignature(
        "stripe",
        `t=${timestamp},v1=${signature}`,
        body,
        secret,
        now
      )
    ).toBe(true);
    expect(
      verifyPaymentWebhookSignature(
        "stripe",
        `t=${timestamp - 301},v1=${signature}`,
        body,
        secret,
        now
      )
    ).toBe(false);
  });

  it("binds provider signatures to their provider and exact body", () => {
    const signature = createHmac("sha256", secret)
      .update(`fal.${body}`)
      .digest("hex");

    expect(verifyProviderWebhookSignature("fal", signature, body, secret)).toBe(true);
    expect(verifyProviderWebhookSignature("other", signature, body, secret)).toBe(false);
    expect(verifyProviderWebhookSignature("fal", signature, `${body} `, secret)).toBe(false);
  });

  it("rejects unsigned payment callbacks and refuses unlinked credit events", async () => {
    vi.stubEnv("STRIPE_WEBHOOK_SECRET", secret);
    const raw = JSON.stringify({ id: "evt_1", type: "payment_intent.succeeded" });
    const timestamp = Math.floor(Date.now() / 1000);
    const signature = createHmac("sha256", secret)
      .update(`${timestamp}.${raw}`)
      .digest("hex");

    const unsigned = await handlePaymentWebhook(
      new NextRequest("http://localhost/api/webhooks/payment", {
        method: "POST",
        headers: { "content-type": "application/json", "stripe-signature": "invalid" },
        body: raw,
      })
    );
    expect(unsigned.status).toBe(401);

    const signed = await handlePaymentWebhook(
      new NextRequest("http://localhost/api/webhooks/payment", {
        method: "POST",
        headers: {
          "content-type": "application/json",
          "stripe-signature": `t=${timestamp},v1=${signature}`,
        },
        body: raw,
      })
    );
    expect(signed.status).toBe(202);
    expect(await signed.json()).toMatchObject({ credited: false });

    mockEvents.paymentEvents.add("stripe:evt_1");
    const duplicate = await handlePaymentWebhook(
      new NextRequest("http://localhost/api/webhooks/payment", {
        method: "POST",
        headers: {
          "content-type": "application/json",
          "stripe-signature": `t=${timestamp},v1=${signature}`,
        },
        body: raw,
      })
    );
    expect(duplicate.status).toBe(200);
    expect(await duplicate.json()).toMatchObject({ deduplicated: true, credited: false });
  });

  it("authenticates, correlates, and deduplicates provider events", async () => {
    vi.stubEnv("PROVIDER_WEBHOOK_SECRET", secret);
    const take = {
      provider_job_id: "job_1",
      provider: "fal",
      status: "running",
    };
    mockDb.takes.push(take);
    const raw = JSON.stringify({
      event_id: "event_1",
      provider_job_id: "job_1",
      status: "complete",
      output_url: "https://cdn.example/video.mp4",
    });
    const signature = createHmac("sha256", secret)
      .update(`fal.${raw}`)
      .digest("hex");
    const makeRequest = (value: string) =>
      new NextRequest("http://localhost/api/webhooks/provider/fal", {
        method: "POST",
        headers: {
          "content-type": "application/json",
          "x-akuko-provider-signature": value,
        },
        body: raw,
      });

    const response = await handleProviderWebhook(makeRequest(signature), {
      params: Promise.resolve({ provider: "fal" }),
    });
    expect(response.status).toBe(200);

    mockEvents.providerResult = "duplicate";
    const duplicate = await handleProviderWebhook(makeRequest(signature), {
      params: Promise.resolve({ provider: "fal" }),
    });
    expect(await duplicate.json()).toMatchObject({ deduplicated: true });

    const invalid = await handleProviderWebhook(makeRequest("invalid"), {
      params: Promise.resolve({ provider: "fal" }),
    });
    expect(invalid.status).toBe(401);
  });
});
