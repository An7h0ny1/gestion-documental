import path from "node:path";
import { defineConfig } from "vitest/config";

export default defineConfig({
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
    },
  },
  test: {
    environment: "node",
    include: ["tests/unit/**/*.test.ts", "tests/integration/**/*.test.ts"],
    setupFiles: ["tests/integration/setup.ts"],
    clearMocks: true,
    // Las pruebas de integración comparten una única base identificada como test.
    fileParallelism: false,
  },
});
