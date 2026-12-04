"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { useReducedMotion } from "@/lib/motion";

export function ParallaxLayer({
  children,
  className = "",
  speed,
}: {
  children?: ReactNode;
  className?: string;
  speed: number;
}) {
  const layerRef = useRef<HTMLDivElement>(null);
  const reducedMotion = useReducedMotion();

  useEffect(() => {
    const layer = layerRef.current;
    if (!layer || reducedMotion) return;

    let frame = 0;
    const update = () => {
      frame = 0;
      const mobileFactor = window.innerWidth < 768 ? 0.35 : 1;
      const offset = Math.min(window.scrollY * speed * mobileFactor, 150);
      layer.style.transform = `translate3d(0, ${offset}px, 0)`;
    };
    const schedule = () => {
      if (!frame) frame = window.requestAnimationFrame(update);
    };

    window.addEventListener("scroll", schedule, { passive: true });
    schedule();
    return () => {
      window.removeEventListener("scroll", schedule);
      if (frame) window.cancelAnimationFrame(frame);
    };
  }, [reducedMotion, speed]);

  return (
    <div ref={layerRef} className={className}>
      {children}
    </div>
  );
}
