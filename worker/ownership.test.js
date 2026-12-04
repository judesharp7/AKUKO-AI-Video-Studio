import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { authorizeRenderRequest } from "./ownership.js";

const payload = {
  userId: "11111111-1111-4111-8111-111111111111",
  projectId: "22222222-2222-4222-8222-222222222222",
  inputAssetIds: ["33333333-3333-4333-8333-333333333333"],
};

describe("render input ownership verification", () => {
  it("checks project and asset ownership using the internal backend endpoint", async () => {
    let request;
    const authorized = await authorizeRenderRequest(payload, {
      backendUrl: "https://studio.example",
      secret: "s".repeat(32),
      fetchImpl: async (url, options) => {
        request = { url: String(url), options };
        return new Response(null, { status: 204 });
      },
    });

    assert.equal(authorized, true);
    assert.equal(request.url, "https://studio.example/api/internal/worker/authorize");
    assert.equal(request.options.headers.authorization, `Bearer ${"s".repeat(32)}`);
    assert.deepEqual(JSON.parse(request.options.body), payload);
  });

  it("rejects foreign/missing records and fails closed on backend errors", async () => {
    assert.equal(await authorizeRenderRequest(payload, {
      backendUrl: "https://studio.example",
      secret: "s".repeat(32),
      fetchImpl: async () => new Response(null, { status: 404 }),
    }), false);

    await assert.rejects(
      authorizeRenderRequest(payload, {
        backendUrl: "https://studio.example",
        secret: "s".repeat(32),
        fetchImpl: async () => new Response(null, { status: 503 }),
      }),
    );
    await assert.rejects(
      authorizeRenderRequest({ ...payload, inputAssetIds: ["not-a-uuid"] }, {
        backendUrl: "https://studio.example",
        secret: "s".repeat(32),
        fetchImpl: async () => new Response(null, { status: 204 }),
      }),
    );
  });
});
