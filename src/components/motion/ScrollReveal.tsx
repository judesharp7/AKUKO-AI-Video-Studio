"use client";

import type { ReactNode } from "react";
import { m } from "framer-motion";
import { motionDurations, motionEasings, useReducedMotion } from "@/lib/motion";

export function ScrollReveal({
  children,
  className,
  delay = 0,
}: {
  children: ReactNode;
  className?: string;
  delay?: number;
}) {
  const reducedMotion = useReducedMotion();

  return (
    <m.div
      className={className}
      initial={reducedMotion ? false : { opacity: 0, y: 14 }}
      whileInView={reducedMotion ? undefined : { opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.16 }}
      transition={{
        duration: reducedMotion ? 0 : motionDurations.standard,
        delay: reducedMotion ? 0 : delay,
        ease: motionEasings.enter,
      }}
    >
      {children}
    </m.div>
  );
}
