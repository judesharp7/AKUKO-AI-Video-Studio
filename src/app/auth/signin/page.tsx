"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Film, Mail, ArrowRight, ShieldCheck } from "lucide-react";
import { ErrorBanner } from "@/components/studio/StateFeedback";
import { MotionProvider } from "@/components/motion/MotionProvider";
import { ParallaxLayer } from "@/components/motion/ParallaxLayer";
import { TiltCard } from "@/components/motion/TiltCard";

export default function SignInPage() {
  const router = useRouter();
  const [mode, setMode] = useState<"signin" | "signup" | "reset">("signin");
  const [email, setEmail] = useState("");
  const [name, setName] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setMessage(null);
    setLoading(true);
    try {
      const endpoint =
        mode === "signup" ? "signup" : mode === "reset" ? "password-reset" : "signin";
      const res = await fetch(`/api/auth/${endpoint}`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(
          mode === "signup" ? { email, name, password } : mode === "reset" ? { email } : { email, password },
        ),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data?.error?.userMessage || "Unable to continue. Please try again.");
      } else if (mode !== "signin") {
        setMessage(data.message);
      } else {
        router.push("/dashboard");
      }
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
        <TiltCard maxTilt={2} className="w-full max-w-md rounded-2xl border border-[#26262F] bg-[#15151C] p-8 space-y-6">
        <div className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl studio-gradient">
            <Film className="h-5 w-5 text-white" />
          </div>
          <div>
            <h1 className="text-xl font-bold text-white">
              {mode === "signup" ? "Create your account" : mode === "reset" ? "Reset your password" : "Welcome to AKUKO"}
            </h1>
            <p className="text-xs text-[#A1A1AA]">Sign in or create your studio account</p>
          </div>
        </div>

        {error && <ErrorBanner message={error} />}
        {message && (
          <div role="status" className="rounded-xl border border-[#26262F] bg-[#0B0B10] px-3 py-3 text-sm text-[#A1A1AA]">
            {message}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          {mode === "signup" && (
            <div>
              <label className="block text-xs font-medium text-[#A1A1AA] mb-1.5">Full Name</label>
              <input
                type="text"
                required
                maxLength={100}
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Your name"
                className="w-full rounded-xl border border-[#26262F] bg-[#0B0B10] px-3.5 py-2.5 text-sm text-white placeholder-[#A1A1AA]/50 focus:border-[#7C5CFF] focus:outline-none"
              />
            </div>
          )}
          <div>
            <label className="block text-xs font-medium text-[#A1A1AA] mb-1.5">Email Address</label>
            <div className="relative">
              <Mail className="absolute left-3.5 top-3 h-4 w-4 text-[#A1A1AA]" />
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@studio.com"
                className="w-full rounded-xl border border-[#26262F] bg-[#0B0B10] pl-10 pr-3.5 py-2.5 text-sm text-white placeholder-[#A1A1AA]/50 focus:border-[#7C5CFF] focus:outline-none"
              />
            </div>
          </div>
          {mode !== "reset" && <div>
            <label className="block text-xs font-medium text-[#A1A1AA] mb-1.5">Password</label>
            <input
              type="password"
              required
              minLength={mode === "signup" ? 10 : 1}
              autoComplete={mode === "signup" ? "new-password" : "current-password"}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder={mode === "signup" ? "At least 10 characters" : "Your password"}
              className="w-full rounded-xl border border-[#26262F] bg-[#0B0B10] px-3.5 py-2.5 text-sm text-white placeholder-[#A1A1AA]/50 focus:border-[#7C5CFF] focus:outline-none"
            />
          </div>}

          {mode !== "reset" && <div className="flex items-center gap-2 rounded-xl border border-[#26262F] bg-[#0B0B10] px-3 py-2 text-xs text-[#A1A1AA]">
            <ShieldCheck className="h-4 w-4 text-[#22C55E]" />
            Secure email authentication powered by Supabase
          </div>}

          <button
            type="submit"
            disabled={loading}
            className="flex w-full items-center justify-center gap-2 rounded-xl studio-gradient px-5 py-3 text-sm font-semibold text-white hover:opacity-95 transition disabled:opacity-50"
          >
            {loading
              ? "Please wait..."
              : mode === "signup"
                ? "Create account"
                : mode === "reset"
                  ? "Send reset link"
                  : "Sign in"}
            <ArrowRight className="h-4 w-4" />
          </button>
        </form>

        {mode === "signin" && (
          <button
            type="button"
            className="block w-full text-center text-xs text-[#A1A1AA] underline hover:text-white"
            onClick={() => {
              setMode("reset");
              setError(null);
              setMessage(null);
            }}
          >
            Forgot password?
          </button>
        )}

        <p className="text-center text-xs text-[#A1A1AA]">
          {mode === "signup" ? "Already have an account?" : mode === "reset" ? "Remembered your password?" : "New to AKUKO?"}{" "}
          <button
            type="button"
            className="underline hover:text-white"
            onClick={() => {
              setMode(mode === "signup" ? "signin" : mode === "reset" ? "signin" : "signup");
              setError(null);
              setMessage(null);
            }}
          >
            {mode === "signup" ? "Sign in" : "Create account"}
          </button>
        </p>

        <p className="text-center text-xs text-[#A1A1AA]">
          <Link href="/" className="hover:text-white underline">
            Back to home
          </Link>
        </p>
        </TiltCard>
      </main>
    </MotionProvider>
  );
}
