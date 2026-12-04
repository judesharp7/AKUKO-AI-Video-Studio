import { timingSafeEqual } from "node:crypto";

export function hasValidWorkerSecret(
  authorization: string | null,
  expectedSecret: string | undefined,
): boolean {
  if (
    !expectedSecret ||
    expectedSecret.length < 32 ||
    !authorization?.startsWith("Bearer ")
  ) {
    return false;
  }

  const provided = Buffer.from(authorization.slice(7));
  const expected = Buffer.from(expectedSecret);
  return provided.length === expected.length && timingSafeEqual(provided, expected);
}
