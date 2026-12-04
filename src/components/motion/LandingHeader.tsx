"use client";

import Link from "next/link";
import { Film } from "lucide-react";
import { useScroll, useMotionValueEvent, m } from "framer-motion";
import { useState } from "react";
import { useReducedMotion } from "@/lib/motion";

export function LandingHeader() {
  const { scrollY } = useScroll();
  const [scrolled, setScrolled] = useState(false);
  const reducedMotion = useReducedMotion();

  useMotionValueEvent(scrollY, "change", (value) => {
    setScrolled(value > 24);
  });

  return (
    <m.header
      className={`sticky top-0 z-30 border-b backdrop-blur-xl ${
        scrolled ? "border-[#26262F]/90 bg-[#0B0B10]/90" : "border-transparent bg-[#0B0B10]/55"
      }`}
    >
      <m.div
        animate={{ scale: !reducedMotion && scrolled ? 0.97 : 1 }}
        transition={{ duration: 0.22 }}
        className="mx-auto flex max-w-7xl items-center justify-between px-5 py-4 sm:px-6"
      >
        <Link href="/" className="flex items-center gap-2.5 rounded-lg focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#A78BFA]">
          <span className="flex h-9 w-9 items-center justify-center rounded-xl studio-gradient">
            <Film className="h-5 w-5 text-white" aria-hidden="true" />
          </span>
          <span className="text-lg font-bold tracking-tight text-white">AKUKO</span>
          <span className="hidden rounded-full border border-[#26262F] bg-[#15151C] px-2.5 py-0.5 text-[11px] text-[#A1A1AA] sm:inline-block">
            AI Video Studio
          </span>
        </Link>
        <nav aria-label="Main navigation" className="flex items-center gap-2 sm:gap-3">
          <Link
            href="/auth/signin"
            className="rounded-xl px-3 py-2 text-sm font-medium text-[#D4D4DC] transition-colors hover:text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#A78BFA] sm:px-4"
          >
            Sign In
          </Link>
          <Link
            href="/projects/new"
            className="rounded-xl studio-gradient px-4 py-2 text-sm font-semibold text-white shadow-md transition-transform hover:scale-[1.02] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white sm:px-5"
          >
            Open Studio
          </Link>
        </nav>
      </m.div>
    </m.header>
  );
}
