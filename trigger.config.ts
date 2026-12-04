import { defineConfig } from "@trigger.dev/sdk";

const project = process.env.TRIGGER_PROJECT_REF;
if (!project) {
  throw new Error("Set TRIGGER_PROJECT_REF before running Trigger.dev commands.");
}

export default defineConfig({
  project,
  dirs: ["./trigger"],
  tsconfig: "./tsconfig.json",
  maxDuration: 1800,
  retries: {
    enabledInDev: false,
    default: {
      maxAttempts: 3,
      minTimeoutInMs: 1_000,
      maxTimeoutInMs: 30_000,
      factor: 2,
      randomize: true,
    },
  },
});
