import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

export default defineConfig({
  resolve: {
    alias: { "@": fileURLToPath(new URL("./", import.meta.url)) },
  },
  test: {
    include: ["chem-engine/**/*.test.ts", "components/**/*.test.ts"],
    environment: "node",
    // Tests are kept locally and are not in the published repo.
    passWithNoTests: true,
  },
});
