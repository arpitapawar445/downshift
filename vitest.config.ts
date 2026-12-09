import { defineConfig } from "vitest/config";
import path from "node:path";

export default defineConfig({
  // Tests never touch CSS; skip the Tailwind PostCSS pipeline entirely.
  css: { postcss: { plugins: [] } },
  test: {
    include: ["tests/**/*.test.ts"],
    environment: "node",
    reporters: ["default"],
  },
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "."),
    },
  },
});
