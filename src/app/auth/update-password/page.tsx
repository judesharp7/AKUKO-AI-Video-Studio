"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { ErrorBanner } from "@/components/studio/StateFeedback";
import { MotionProvider } from "@/components/motion/MotionProvider";
import { ParallaxLayer } from "@/components/motion/ParallaxLayer";
import { TiltCard } from "@/components/motion/TiltCard";

export default function UpdatePasswordPage() {
  const router = useRouter();
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const response = await fetch("/api/auth/update-password", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ password }),
      });
      if (!response.ok) {
        const result = await response.json();
        setError(result?.error?.userMessage || "Unable to update password.");
        return;
      }
      router.replace("/dashboard");
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <MotionProvider>
      <main className="relative isolate flex min-h-screen items-center justify-center overflow-hidden bg-[#0B0B10] px-4 py-12">
        <div className="pointer-events-none absolute inset-0 -z-10" aria-hidden="true">
          <ParallaxLayer speed={0.04} className="absolute -left-24 top-12 h-72 w-72 rounded-full bg-violet-700/20 blur-[100px]" />
          <ParallaxLayer speed={0.08} className="absolute -right-20 bottom-0 h-80 w-80 rounded-full bg-blue-600/15 blur-[110px]" />
        </div>
        <TiltCard maxTilt={2} className="w-full max-w-md">
          <form onSubmit={handleSubmit} className="space-y-5 rounded-2xl border border-[#26262F] bg-[#15151C] p-8">
            <div>
              <h1 className="text-xl font-bold text-white">Set a new password</h1>
              <p className="mt-2 text-sm text-[#A1A1AA]">Choose a password with at least 10 characters.</p>
            </div>
            {error && <ErrorBanner message={error} />}
            <label className="block text-xs font-medium text-[#A1A1AA]">
              New password
              <input
                type="password"
                autoComplete="new-password"
                minLength={10}
                required
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                className="mt-2 w-full rounded-xl border border-[#26262F] bg-[#0B0B10] px-3.5 py-2.5 text-sm text-white focus:border-[#7C5CFF] focus:outline-none"
              />
            </label>
            <button
              type="submit"
              disabled={loading}
              className="w-full rounded-xl studio-gradient px-5 py-3 text-sm font-semibold text-white disabled:opacity-50"
            >
              {loading ? "Updating..." : "Update password"}
            </button>
          </form>
        </TiltCard>
      </main>
    </MotionProvider>
  );
}
