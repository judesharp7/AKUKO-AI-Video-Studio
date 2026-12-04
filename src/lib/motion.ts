"use client";

import { useEffect, useState } from "react";

export const motionDurations = {
  quick: 0.16,
  standard: 0.28,
  slow: 0.48,
} as const;

export const motionEasings = {
  enter: [0.22, 1, 0.36, 1],
  standard: [0.2, 0.8, 0.2, 1],
} as const;

export type MotionEnvironment = {
  reducedMotion: boolean;
  saveData: boolean;
  screenWidth: number;
  deviceMemory?: number;
  hardwareConcurrency?: number;
  webgl: boolean;
};

export function shouldEnableWebGL(environment: MotionEnvironment) {
  return (
    !environment.reducedMotion &&
    !environment.saveData &&
    environment.screenWidth >= 900 &&
    (environment.deviceMemory === undefined || environment.deviceMemory > 4) &&
    (environment.hardwareConcurrency === undefined || environment.hardwareConcurrency > 4) &&
    environment.webgl
  );
}

export function useReducedMotion() {
  const [reducedMotion, setReducedMotion] = useState(true);

  useEffect(() => {
    const preference = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => setReducedMotion(preference.matches);

    update();
    preference.addEventListener("change", update);
    return () => preference.removeEventListener("change", update);
  }, []);

  return reducedMotion;
}
