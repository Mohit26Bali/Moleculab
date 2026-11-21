import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  globalIgnores([".next/**", "out/**", "build/**", "next-env.d.ts"]),
  // chem-engine/ stays framework-agnostic: pure functions, testable in isolation.
  {
    files: ["chem-engine/**/*.{ts,tsx}"],
    rules: {
      "no-restricted-imports": [
        "error",
        {
          patterns: [
            { group: ["react", "react-dom", "react/*"], message: "chem-engine/ must not import React." },
            { group: ["next", "next/*"], message: "chem-engine/ must not import Next.js." },
            { group: ["@/components/*", "@/app/*", "@/modules/*", "@/hooks/*"], message: "chem-engine/ must not import from the app/UI layers." },
          ],
        },
      ],
    },
  },
]);

export default eslintConfig;
