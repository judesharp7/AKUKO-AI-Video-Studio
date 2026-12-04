import { createHmac, timingSafeEqual } from "node:crypto";

type PaymentProvider = "paystack" | "stripe" | "flutterwave";

function constantTimeEqual(left: string, right: string): boolean {
  const leftBuffer = Buffer.from(left);
  const rightBuffer = Buffer.from(right);
  return leftBuffer.length === rightBuffer.length && timingSafeEqual(leftBuffer, rightBuffer);
}

export function verifyPaymentWebhookSignature(
  provider: PaymentProvider,
  signature: string | null,
  rawBody: string,
  secret: string,
  nowMilliseconds = Date.now()
): boolean {
  if (!signature || !secret) return false;

  if (provider === "flutterwave") {
    return constantTimeEqual(signature, secret);
  }

  if (provider === "paystack") {
    const expected = createHmac("sha512", secret).update(rawBody).digest("hex");
    return constantTimeEqual(signature.toLowerCase(), expected);
  }

  const fields = signature.split(",").map((field) => field.split("=", 2));
  const timestamp = fields.find(([key]) => key === "t")?.[1];
  const signatures = fields.filter(([key]) => key === "v1").map(([, value]) => value);
  const timestampSeconds = Number(timestamp);
  if (
    !Number.isInteger(timestampSeconds) ||
    Math.abs(Math.floor(nowMilliseconds / 1000) - timestampSeconds) > 300 ||
    signatures.length === 0
  ) {
    return false;
  }

  const expected = createHmac("sha256", secret)
    .update(`${timestampSeconds}.${rawBody}`)
    .digest("hex");
  return signatures.some((candidate) => constantTimeEqual(candidate, expected));
}

export function verifyProviderWebhookSignature(
  provider: string,
  signature: string | null,
  rawBody: string,
  secret: string
): boolean {
  if (!signature || !secret) return false;
  const expected = createHmac("sha256", secret)
    .update(`${provider}.${rawBody}`)
    .digest("hex");
  return constantTimeEqual(signature, expected);
}
