import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { hasValidWorkerSecret } from "./auth.js";

const secret = "a".repeat(32);

describe("worker authorization", () => {
  it("accepts only the configured bearer secret", () => {
    assert.equal(hasValidWorkerSecret(`Bearer ${secret}`, secret), true);
    assert.equal(hasValidWorkerSecret(`Bearer ${"b".repeat(32)}`, secret), false);
    assert.equal(hasValidWorkerSecret(undefined, secret), false);
  });

  it("fails closed when the secret is missing or too short", () => {
    assert.equal(hasValidWorkerSecret(`Bearer ${secret}`, undefined), false);
    assert.equal(hasValidWorkerSecret("Bearer short", "short"), false);
  });
});
