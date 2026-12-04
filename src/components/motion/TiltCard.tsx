"use client";

import { useRef, type PointerEvent, type ReactNode } from "react";
import { useReducedMotion } from "@/lib/motion";

export function TiltCard({
  children,
  className = "",
  maxTilt = 8,
}: {
  children: ReactNode;
  className?: string;
  maxTilt?: number;
}) {
  const cardRef = useRef<HTMLDivElement>(null);
  const glareRef = useRef<HTMLDivElement>(null);
  const reducedMotion = useReducedMotion();

  function onPointerMove(event: PointerEvent<HTMLDivElement>) {
    const card = cardRef.current;
    const glare = glareRef.current;
    if (!card || !glare || reducedMotion || event.pointerType !== "mouse") return;

    const bounds = card.getBoundingClientRect();
    const x = (event.clientX - bounds.left) / bounds.width;
    const y = (event.clientY - bounds.top) / bounds.height;
    const tiltLimit = Math.min(Math.max(maxTilt, 0), 8);
    const rotateY = (x - 0.5) * tiltLimit * 2;
    const rotateX = (0.5 - y) * tiltLimit * 2;

    card.style.transform = `perspective(900px) rotateX(${rotateX}deg) rotateY(${rotateY}deg)`;
    glare.style.transform = `translate3d(${(x - 0.5) * 55}px, ${(y - 0.5) * 55}px, 0)`;
    glare.style.opacity = "1";
  }

  function resetTilt() {
    if (cardRef.current) cardRef.current.style.transform = "";
    if (glareRef.current) {
      glareRef.current.style.transform = "";
      glareRef.current.style.opacity = "0";
    }
  }

  return (
    <div
      ref={cardRef}
      onPointerMove={onPointerMove}
      onPointerLeave={resetTilt}
      className={`motion-tilt-card relative ${className}`}
    >
      <div
        ref={glareRef}
        aria-hidden="true"
        className="motion-tilt-glare pointer-events-none absolute -inset-8 z-0 opacity-0"
      />
      <div className="relative z-10">{children}</div>
    </div>
  );
}
