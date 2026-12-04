"use client";

import { useEffect } from "react";
import { useReducedMotion } from "@/lib/motion";

export function LandingMotionController() {
  const reducedMotion = useReducedMotion();

  useEffect(() => {
    if (reducedMotion || window.innerWidth < 768) return;

    let disposed = false;
    let disposeScroll: (() => void) | undefined;

    void Promise.all([
      import("lenis"),
      import("gsap"),
      import("gsap/ScrollTrigger"),
    ]).then(([lenisModule, gsapModule, scrollTriggerModule]) => {
      if (disposed) return;
      const Lenis = lenisModule.default;
      const gsap = gsapModule.gsap;
      const ScrollTrigger = scrollTriggerModule.ScrollTrigger;
      gsap.registerPlugin(ScrollTrigger);

      const smoothScroll = new Lenis({
        autoRaf: true,
        duration: 0.9,
        smoothWheel: true,
      });
      smoothScroll.on("scroll", ScrollTrigger.update);

      const handleVisibility = () => {
        if (document.hidden) smoothScroll.stop();
        else smoothScroll.start();
      };
      document.addEventListener("visibilitychange", handleVisibility);
      disposeScroll = () => {
        document.removeEventListener("visibilitychange", handleVisibility);
        smoothScroll.destroy();
      };
    }).catch((error: unknown) => {
      console.error("Landing smooth-scroll enhancement failed; native scrolling remains available.", error);
    });

    return () => {
      disposed = true;
      disposeScroll?.();
    };
  }, [reducedMotion]);

  return null;
}
