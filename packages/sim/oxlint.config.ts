import type { FileContractOptions } from "eslint-plugin-file-contract";
import { defineConfig } from "oxlint";

/**
 * @kaidan/sim の src の構成。ボットに何千回も冒険させ、難しさを数字で見る（ロードマップ段階 0）。
 * core と同じく src/<領域>/<file> の深さに固定し、下の向きにだけ依存する。
 *
 * - cli.ts: 回数を受け取り、Markdown を出す入口
 * - report: 結果をまとめて Markdown にする。run の型だけを使う
 * - run: 1 回の冒険を最後まで遊ばせ、不変条件を確かめる。bot を使う
 * - bot: 状態から 1 手を選ぶ
 *
 * ゲームのルールは @kaidan/core の公開 API だけで動かす（core の中身に手を入れない）。
 */

const MAX_LINES = { max: 200, skipBlankLines: true, skipComments: true };
const MAX_LINES_PER_FUNCTION = {
  max: 40,
  skipBlankLines: true,
  skipComments: true,
};
const TEST_MAX_LINES = { max: 300, skipBlankLines: true, skipComments: true };

const contract = (
  options: Omit<FileContractOptions, "locale">,
): ["error", FileContractOptions] => [
  "error",
  {
    cognitiveComplexity: 10,
    declarations: ["function", "constant", "type"],
    exports: [{ kind: "function" }, { kind: "constant" }, { kind: "type" }],
    locale: "ja",
    maxLines: MAX_LINES,
    maxLinesPerFunction: MAX_LINES_PER_FUNCTION,
    ...options,
  },
];

const tests = ["src/**/test.ts", "src/**/fixture.ts"];
const specs = ["src/**/spec.ts"];
const notLayerCode = [...tests, ...specs];
const core = { from: "@kaidan/core" };

const layer = (dir: string, imports: FileContractOptions["imports"]) => ({
  excludeFiles: notLayerCode,
  files: [`src/${dir}/**`],
  rules: {
    "file-contract/file-contract": contract({
      imports: [{ from: "./*.ts" }, ...(imports ?? [])],
      role: dir,
    }),
  },
});

export default defineConfig({
  categories: { correctness: "error", suspicious: "warn" },
  jsPlugins: ["eslint-plugin-file-contract"],
  overrides: [
    {
      files: ["src/**/test.ts"],
      rules: {
        "vitest/no-standalone-expect": [
          "error",
          { additionalTestBlockFunctions: ["specIt", "specIt.each"] },
        ],
      },
    },
    {
      files: ["src/**"],
      rules: {
        complexity: ["error", 10],
        "file-contract/allowed-files": [
          "error",
          {
            allowed: ["cli.ts", "bot/*.ts", "run/*.ts", "report/*.ts"],
            locale: "ja",
            scope: "src",
          },
        ],
      },
    },
    layer("bot", [core]),
    layer("run", [core, { from: "../bot/bot.ts" }]),
    layer("report", [{ from: "../run/run.ts", typeOnly: true }]),
    {
      files: ["src/cli.ts"],
      rules: {
        "file-contract/file-contract": contract({
          declarations: ["constant"],
          exports: [],
          imports: [
            { from: "node:util", names: ["parseArgs"] },
            { from: "./report/report.ts" },
            { from: "./run/run.ts" },
          ],
          role: "入口（cli.ts）",
          sideEffects: ["console.log"],
        }),
      },
    },
    {
      files: specs,
      rules: {
        "file-contract/file-contract": contract({
          declarations: ["constant"],
          exports: [{ call: ["defineSpec"], kind: "constant", name: "spec" }],
          imports: [{ from: "spec-contract", names: ["defineSpec"] }],
          role: "仕様（spec.ts）",
        }),
      },
    },
    {
      files: ["src/**/fixture.ts"],
      rules: {
        "file-contract/file-contract": contract({
          imports: [core],
          maxLinesPerFunction: undefined,
          role: "テスト用の状態づくり（fixture.ts）",
        }),
      },
    },
    {
      files: ["src/**/test.ts"],
      rules: {
        "file-contract/file-contract": contract({
          cognitiveComplexity: undefined,
          exports: [],
          imports: [
            core,
            { from: "vitest" },
            { from: "spec-contract/vitest", names: ["specIt"] },
            { from: "./*.ts" },
            { from: "../*/*.ts" },
          ],
          maxLines: TEST_MAX_LINES,
          maxLinesPerFunction: undefined,
          role: "テスト（test.ts）",
          sideEffects: ["describe", "specIt", "specIt.each"],
        }),
      },
    },
  ],
  plugins: ["typescript", "unicorn", "import", "oxc", "vitest"],
  rules: {
    "typescript/consistent-type-definitions": ["error", "type"],
    "typescript/no-explicit-any": "error",
    "typescript/no-non-null-assertion": "error",
  },
});
