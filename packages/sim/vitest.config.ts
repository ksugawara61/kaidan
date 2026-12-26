import { specCoverageReporter } from "spec-contract/reporter";
import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    include: ["src/**/test.ts"],
    // ボットに何回か冒険させるテストがあるので長めにする
    testTimeout: 120_000,
    reporters: ["default", specCoverageReporter({ specDir: "src" })],
  },
});
