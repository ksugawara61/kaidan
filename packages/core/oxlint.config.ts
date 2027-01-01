import type { FileContractOptions } from "eslint-plugin-file-contract";
import { defineConfig } from "oxlint";

/**
 * @kaidan/core の src のレイヤー構成。上の層から下の層にだけ依存してよい。
 * spec-contract（ksugawara61/spec-contract）の oxlint.config.ts と同じ書き方にしている。
 *
 * - 入口: src/index.ts。アプリが import する公開 API。下の層の値を公開名で export するだけ
 * - store: 状態を 1 つ持ち、行動（action）を rules の step（reducer）に通して入れ替え、購読側に知らせる（flux の store）
 * - rules: 1 手ずつのターン処理（行動 → 次の状態）。systems と domain を使う
 * - systems: マップ生成・視界・経路探索。domain だけを使う
 * - domain: 型・乱数・座標・セーブなど、ほかに依存しない部品
 *
 * どの層も外部の module を使わない（Hermes・Node・ブラウザのどこでも同じに動く純粋な TS にする）。
 * 各層は src/<層>/<領域>/<file> の深さに固定する（allowed-files）。
 * domain と rules の領域の中心は index.ts に書き、名前の付いたファイルはその領域の独自の概念だけにする
 * （DOMAIN_CONCEPTS・RULES_CONCEPTS）。フォルダー名をくり返した domain/bag/bag.ts や
 * rules/shop/shop.ts のようなファイルは置けない。
 * 深さが決まっているので、相対パスの glob だけで依存の向きを書ける。
 */

/**
 * domain の各領域に置けるファイル。中心の index.ts・型の types.ts・仕様とテストのほかは、
 * 領域の独自の概念として名前で 1 つずつ許す。新しい概念のファイルを足すときはここに足す
 */
const DOMAIN_FILES = ["index", "types", "spec", "test", "fixture"].map(
  (name) => `domain/*/${name}.ts`,
);
/** rules の各領域に置けるファイル。domain と同じ考え方で、独自の概念は名前で 1 つずつ許す */
const RULES_FILES = ["index", "spec", "test", "fixture"].map(
  (name) => `rules/*/${name}.ts`,
);
/** rules/item は持ち物の出し入れ（inventory）と使う（use）が並ぶ領域で、中心の index.ts を持たない */
const RULES_CONCEPTS = [
  "rules/fight/moves.ts",
  "rules/item/inventory.ts",
  "rules/item/use.ts",
  "rules/shop/stock.ts",
  "rules/skill/martial.ts",
  "rules/turn/descend.ts",
  "rules/turn/enemy-turn.ts",
  "rules/turn/floor.ts",
  "rules/turn/spawn.ts",
  "rules/turn/start.ts",
];
const DOMAIN_CONCEPTS = [
  "domain/boss/parts.ts",
  "domain/enemy/drops.ts",
  "domain/enemy/footprint.ts",
  "domain/enemy/stats.ts",
  "domain/item/defs.ts",
  "domain/state/action.ts",
];

const sameLayer = [{ from: "./*.ts" }, { from: "../*/*.ts" }];
const domain = [{ from: "../../domain/*/*.ts" }];
const systems = [{ from: "../../systems/*/*.ts" }];
const rules = [{ from: "../../rules/*/*.ts" }];

/** サイズの上限。空行とコメントは数えない（コメントを削って収める方向に働かせないため） */
const MAX_LINES = { max: 200, skipBlankLines: true, skipComments: true };
const MAX_LINES_PER_FUNCTION = {
  max: 40,
  skipBlankLines: true,
  skipComments: true,
};
const COGNITIVE_COMPLEXITY = 10;
/** 循環的複雑度 10: McCabe の元の推奨値 */
const COMPLEXITY = 10;
/** テストは盤面の文字列が長くなるので、ファイルの上限を緩め、関数の上限は付けない */
const TEST_MAX_LINES = { max: 300, skipBlankLines: true, skipComments: true };

const contract = (
  options: Omit<FileContractOptions, "locale">,
): ["error", FileContractOptions] => [
  "error",
  {
    cognitiveComplexity: COGNITIVE_COMPLEXITY,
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

const layerOverrides = [
  {
    excludeFiles: notLayerCode,
    files: ["src/domain/**"],
    rules: {
      "file-contract/file-contract": contract({
        imports: sameLayer,
        role: "domain",
      }),
    },
  },
  {
    excludeFiles: notLayerCode,
    files: ["src/systems/**"],
    rules: {
      "file-contract/file-contract": contract({
        imports: [...sameLayer, ...domain],
        role: "systems（生成・視界・探索）",
      }),
    },
  },
  {
    excludeFiles: notLayerCode,
    files: ["src/rules/**"],
    rules: {
      "file-contract/file-contract": contract({
        imports: [...sameLayer, ...domain, ...systems],
        role: "rules（ターン処理）",
      }),
    },
  },
  {
    excludeFiles: notLayerCode,
    files: ["src/store/**"],
    rules: {
      "file-contract/file-contract": contract({
        imports: [...sameLayer, ...domain, ...rules],
        role: "store（状態の入れ物）",
      }),
    },
  },
];

const entryOverrides = [
  {
    files: ["src/index.ts"],
    rules: {
      "file-contract/file-contract": contract({
        declarations: ["constant", "type"],
        exports: [{ kind: "constant" }, { kind: "type" }],
        imports: [
          { from: "./domain/*/*.ts" },
          { from: "./rules/*/*.ts" },
          { from: "./store/*/*.ts" },
        ],
        role: "公開 API の入口（index.ts）",
      }),
    },
  },
];

/** ファイル種別ごとの契約。層の契約より後に書いて、同じファイルでは種別の契約を優先させる */
const fileKindOverrides = [
  {
    excludeFiles: notLayerCode,
    files: ["src/domain/bag/**"],
    rules: {
      // 持ち物と装備（bag）は親のゲームの状態（domain/state/types.ts）を読まない。親が bag の型を束ねる
      "file-contract/file-contract": contract({
        imports: [
          { from: "./*.ts" },
          { from: "../gear/index.ts" },
          { from: "../item/*.ts" },
          { from: "../material/types.ts", typeOnly: true },
        ],
        role: "domain（持ち物と装備）",
      }),
    },
  },
  {
    excludeFiles: notLayerCode,
    files: ["src/domain/hero/**"],
    rules: {
      // プレイヤーその人（hero）は親のゲームの状態（domain/state/types.ts）を読まない。親が hero の型を束ねる
      "file-contract/file-contract": contract({
        imports: [
          { from: "./*.ts" },
          { from: "../actor/types.ts", typeOnly: true },
          { from: "../grid/types.ts", typeOnly: true },
        ],
        role: "domain（プレイヤーその人）",
      }),
    },
  },
  {
    excludeFiles: notLayerCode,
    files: ["src/domain/floor/**"],
    rules: {
      // 今いる階（floor）は親のゲームの状態（domain/state/types.ts）を読まない。親が floor の型を束ねる
      "file-contract/file-contract": contract({
        imports: [
          { from: "./*.ts" },
          { from: "../boss/types.ts", typeOnly: true },
          { from: "../enemy/types.ts", typeOnly: true },
          { from: "../grid/types.ts", typeOnly: true },
          { from: "../item/types.ts", typeOnly: true },
          { from: "../material/types.ts", typeOnly: true },
          { from: "../shop/types.ts", typeOnly: true },
          { from: "../trap/types.ts", typeOnly: true },
        ],
        role: "domain（今いる階）",
      }),
    },
  },
  {
    files: ["src/domain/state/types.ts"],
    rules: {
      "file-contract/file-contract": contract({
        declarations: ["type"],
        exports: [{ kind: "type" }],
        // 行数の上限に収めるため、状態の一部の型（ボス）は隣のファイルに置いて型だけ読む。
        // 子の領域（bag・item）は自分の型を types.ts に持ち、親の状態がそれを型だけ読んで束ねる
        imports: [
          { from: "./*.ts", typeOnly: true },
          { from: "../*/types.ts", typeOnly: true },
        ],
        role: "ゲームの状態の型（types.ts）",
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
        imports: [...sameLayer, ...domain, ...systems],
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
          { from: "vitest" },
          { from: "spec-contract/vitest", names: ["specIt"] },
          { from: "./*.ts" },
          { from: "../../*/*/*.ts" },
        ],
        maxLines: TEST_MAX_LINES,
        maxLinesPerFunction: undefined,
        role: "テスト（test.ts）",
        sideEffects: ["describe", "specIt", "specIt.each"],
      }),
    },
  },
];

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
        complexity: ["error", COMPLEXITY],
        "file-contract/allowed-files": [
          "error",
          {
            allowed: [
              "index.ts",
              ...DOMAIN_FILES,
              ...DOMAIN_CONCEPTS,
              "systems/*/*.ts",
              ...RULES_FILES,
              ...RULES_CONCEPTS,
              "store/*/*.ts",
            ],
            locale: "ja",
            scope: "src",
          },
        ],
      },
    },
    ...layerOverrides,
    ...entryOverrides,
    ...fileKindOverrides,
  ],
  plugins: ["typescript", "unicorn", "import", "oxc", "vitest"],
  rules: {
    "typescript/consistent-type-definitions": ["error", "type"],
    "typescript/no-explicit-any": "error",
    "typescript/no-non-null-assertion": "error",
  },
});
