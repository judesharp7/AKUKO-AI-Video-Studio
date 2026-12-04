import { afterEach, describe, expect, it, vi } from "vitest";

const storageMock = vi.hoisted(() => ({
  createSignedUploadUrl: vi.fn(async (key: string) => ({
    data: { signedUrl: `https://storage.example/upload/${key}?token=short-lived` },
    error: null,
  })),
}));

vi.mock("@supabase/supabase-js", () => ({
  createClient: () => ({
    storage: {
      from: () => ({ createSignedUploadUrl: storageMock.createSignedUploadUrl }),
    },
  }),
}));

import { createSignedUploadUrl } from "@/lib/storage/r2";

afterEach(() => {
  vi.unstubAllEnvs();
  storageMock.createSignedUploadUrl.mockClear();
});

describe("private Supabase Storage uploads", () => {
  it("issues only an owner-prefixed signed upload URL without a public URL", async () => {
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "https://supabase.example");
    vi.stubEnv("SUPABASE_SERVICE_ROLE_KEY", "test-service-role-key");
    vi.stubEnv("SUPABASE_STORAGE_BUCKET", "akuko-assets");
    vi.stubEnv("R2_ACCESS_KEY_ID", "");
    vi.stubEnv("R2_SECRET_ACCESS_KEY", "");
    vi.stubEnv("R2_BUCKET_NAME", "");
    vi.stubEnv("R2_ENDPOINT", "");

    const result = await createSignedUploadUrl(
      "11111111-1111-4111-8111-111111111111",
      "22222222-2222-4222-8222-222222222222",
      "portrait.png",
    );

    expect(result.provider).toBe("supabase");
    expect(result.storageKey).toMatch(
      /^11111111-1111-4111-8111-111111111111\/22222222-2222-4222-8222-222222222222\//,
    );
    expect(result.uploadUrl).toContain("token=short-lived");
    expect(result).not.toHaveProperty("publicUrl");
  });

  it("fails closed when the unsupported R2 signer is selected", async () => {
    vi.stubEnv("R2_ACCESS_KEY_ID", "configured");
    vi.stubEnv("R2_SECRET_ACCESS_KEY", "configured");
    vi.stubEnv("R2_BUCKET_NAME", "assets");
    vi.stubEnv("R2_ENDPOINT", "https://r2.example");

    await expect(createSignedUploadUrl("owner-id", "asset-id", "clip.mp4")).rejects.toThrow(
      "R2 uploads are disabled",
    );
    expect(storageMock.createSignedUploadUrl).not.toHaveBeenCalled();
  });
});
