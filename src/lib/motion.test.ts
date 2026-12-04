import { describe, expect, it } from "vitest";
import { shouldEnableWebGL } from "./motion";

const capableDevice = {
  reducedMotion: false,
  saveData: false,
  screenWidth: 1440,
  deviceMemory: 8,
  hardwareConcurrency: 8,
  webgl: true,
};

describe("landing WebGL capability gate", () => {
  it("enables the decorative scene on a capable desktop", () => {
    expect(shouldEnableWebGL(capableDevice)).toBe(true);
  });

  it.each([
    ["reduced motion", { reducedMotion: true }],
    ["Save-Data", { saveData: true }],
    ["small screen", { screenWidth: 768 }],
    ["low memory", { deviceMemory: 4 }],
    ["low CPU count", { hardwareConcurrency: 4 }],
    ["WebGL disabled", { webgl: false }],
  ])("keeps the poster fallback for %s", (_reason, overrides) => {
    expect(shouldEnableWebGL({ ...capableDevice, ...overrides })).toBe(false);
  });
});
