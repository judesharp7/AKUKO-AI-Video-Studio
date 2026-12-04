import "server-only";
import { createAdminClient } from "@/lib/supabase/admin";

export async function recordPaymentWebhook(
  provider: "paystack" | "stripe" | "flutterwave",
  eventId: string,
): Promise<"recorded" | "duplicate"> {
  const admin = createAdminClient();
  const { error } = await admin.from("webhook_events").insert({
    provider,
    event_id: eventId,
    event_kind: "payment",
  });

  if (!error) return "recorded";
  if (error.code === "23505") return "duplicate";
  throw new Error("Unable to record the payment webhook event.");
}
