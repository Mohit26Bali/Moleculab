import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

/** Data verification: run on demand (`npm run verify:data`), never in the normal test run. It fetches reference data over the network. */
export default defineConfig({
  resolve: {
    alias: { "@": fileURLToPath(new URL("./", import.meta.url)) },
  },
  test: {
    include: ["scripts/**/*.verify.ts"],
    environment: "node",
    // Tests are kept locally and are not in the published repo.
    passWithNoTests: true,
    testTimeout: 60000,
  },
});
