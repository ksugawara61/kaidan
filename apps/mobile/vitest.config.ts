import { specCoverageReporter } from "spec-contract/reporter";
import { defineConfig } from "vitest/config";

/** テストするのは transform.ts など React Native に依存しない部分だけ */
export default defineConfig({
  test: {
    include: ["src/**/test.ts"],
    reporters: ["default", specCoverageReporter({ specDir: "src" })],
  },
});
