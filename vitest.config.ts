import { defineConfig } from "vitest/config";
import react from "@vitejs/plugin-react";
import path from "path";

export default defineConfig({
  plugins: [react()],
  test: {
    environment: "jsdom",
    globals: true,
    include: ["src/**/*.test.ts", "src/**/*.test.tsx"],
  },
  resolve: {
    alias: {
      "server-only": path.resolve(__dirname, "./src/test-utils/server-only.ts"),
      "@": path.resolve(__dirname, "./src"),
    },
  },
});

