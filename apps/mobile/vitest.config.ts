import { specCoverageReporter } from "spec-contract/reporter";
import { defineConfig } from "vitest/config";

/** テストするのは transform.ts など React Native に依存しない部分だけ */
export default defineConfig({
  // @/shared/features などの import を tsconfig の paths で解決する
  resolve: { tsconfigPaths: true },
  test: {
    include: ["src/**/test.ts"],
    reporters: ["default", specCoverageReporter({ specDir: "src" })],
  },
});
