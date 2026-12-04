const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export async function authorizeRenderRequest(
  payload,
  {
    backendUrl = process.env.WORKER_BACKEND_URL,
    secret = process.env.WORKER_SHARED_SECRET,
    fetchImpl = fetch,
  } = {},
) {
  if (
    !backendUrl ||
    !secret ||
    !UUID_PATTERN.test(payload?.userId ?? "") ||
    !UUID_PATTERN.test(payload?.projectId ?? "") ||
    !Array.isArray(payload?.inputAssetIds) ||
    payload.inputAssetIds.length > 100 ||
    payload.inputAssetIds.some((assetId) => !UUID_PATTERN.test(assetId))
  ) {
    throw new Error("Worker authorization configuration or request is invalid.");
  }

  const endpoint = new URL("/api/internal/worker/authorize", backendUrl);
  if (
    endpoint.protocol !== "https:" &&
    !(endpoint.protocol === "http:" && ["localhost", "127.0.0.1"].includes(endpoint.hostname))
  ) {
    throw new Error("Worker backend URL must use HTTPS.");
  }

  const response = await fetchImpl(endpoint, {
    method: "POST",
    headers: {
      authorization: `Bearer ${secret}`,
      "content-type": "application/json",
    },
    body: JSON.stringify({
      userId: payload.userId,
      projectId: payload.projectId,
      inputAssetIds: payload.inputAssetIds,
    }),
    signal: AbortSignal.timeout(5000),
  });

  if (response.status === 204) return true;
  if (response.status === 404) return false;
  throw new Error("Worker ownership verification failed.");
}
