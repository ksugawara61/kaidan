import type { FileContractOptions } from "eslint-plugin-file-contract";
import { defineConfig } from "oxlint";

/**
 * @kaidan/core の src のレイヤー構成。上の層から下の層にだけ依存してよい。
 * spec-contract（ksugawara61/spec-contract）の oxlint.config.ts と同じ書き方にしている。
 *
 * - 入口: src/index.ts。アプリが import する公開 API。下の層の値を公開名で export するだけ
 * - store: 状態を 1 つ持ち、行動（action）を rules の step（reducer）に通して入れ替え、購読側に知らせる（flux の store）
 * - domain の rules/: 1 手ずつのターン処理（行動 → 次の状態）という出来事。domain の部品と systems を使う
 * - systems: マップ生成・視界・経路探索。domain の部品だけを使う
 * - domain（rules/ 以外）: 型・乱数・座標・セーブなど、ほかに依存しない部品
 *
 * どの層も外部の module を使わない（Hermes・Node・ブラウザのどこでも同じに動く純粋な TS にする）。
 * systems・store は src/<層>/<領域>/<file> の深さに固定する（allowed-files）。
 * domain の領域と rules の領域の中心は index.ts に書き、名前の付いたファイルはその領域の独自の概念だけにする
 * （DOMAIN_CONCEPTS・RULES_CONCEPTS）。フォルダー名をくり返した bag/bag.ts や
 * shop/rules/shop.ts のようなファイルは置けない。
 *
 * 出来事（rules）は、その出来事の持ち主の domain の隣に rules/ として置く（コロケーション）。
 * 持ち主が 1 つの領域なら、その領域の rules/ に（店の精算は shop/rules/checkout/）、
 * いくつもの領域にまたがるなら、兄弟を束ねる親の game/rules/ に置く（turn・combat・throw など）。
 * 領域の rules/ 直下はその領域のいちばんの出来事、rules/<名前>/ はほかの出来事。
 *
 * domain は親子関係を置き場所で表す。子の領域は親の sub-domains/ に、いくつかの領域が使う部品は shared/ に置く。
 *
 *   domain/
 *     shared/          冒険と工房の両方が使う（DOMAIN_SHARED）
 *     game/            ゲームの状態とセーブ（親）
 *       shared/        冒険の中だけで使う（GAME_SHARED）
 *       sub-domains/   hero（level・hunger）・bag（wear）・knowledge・floor（enemy・boss・shop・trap）
 *     workshop/        冒険の外の工房
 *       sub-domains/   stash
 *
 * 依存の約束:
 * 1. 親は自分の子（./sub-domains/<子>/）を読める。孫は読まない（子が束ねて出す）
 * 2. 子は親も兄弟も読めない。兄弟にまたがる処理は親の rules/ が書く
 * 3. shared を読めるのは、それを置いた領域とその子孫だけ（workshop は game/shared を読めない）
 * 4. shared から読めるのは、同じ shared と、それより上の shared だけ
 * 5. 1〜4 は rules/ 以外のファイルの約束。rules/ は GameState を受け取るので、domain のどこでも・systems・
 *    ほかの rules/ を読める。その代わり、rules/ 以外（domain の部品・systems）は rules/ を読めない
 * 6. rules/ のフォルダーどうしで import の輪を作らない（kaidan/no-area-cycle）
 */

/**
 * shared に置く領域。2 つ以上の領域が使う物だけを、使う領域が全部入るいちばん下の段に置く。
 * 1 つの領域しか使わなくなったら、その領域へ戻す。floor/shared のような 3 段目は、入れる物ができたら足す
 */
const DOMAIN_SHARED = ["gear", "material", "rng"];
const GAME_SHARED = ["actor", "condition", "dungeon", "grid", "item", "job"];

/** 親子の領域の置き場所。game と workshop の下に、sub-domains/<子>/ を何段でもくり返せる */
const NESTED_AREAS = ["domain/game/", "domain/workshop/"].map(
  (top) => `${top}*(sub-domains/*/)`,
);
const SHARED_AREAS = [
  ...DOMAIN_SHARED.map((name) => `domain/shared/${name}/`),
  ...GAME_SHARED.map((name) => `domain/game/shared/${name}/`),
];

/**
 * domain の各領域に置けるファイル。中心の index.ts・型の types.ts・仕様とテストのほかは、
 * 領域の独自の概念として名前で 1 つずつ許す。新しい概念のファイルを足すときはここに足す
 */
const DOMAIN_FILES = [...NESTED_AREAS, ...SHARED_AREAS].flatMap((area) =>
  ["index", "types", "spec", "test", "fixture"].map(
    (name) => `${area}${name}.ts`,
  ),
);
/**
 * 出来事（rules/）の置き場所。親子の領域の rules/ 直下（その領域のいちばんの出来事）と、
 * rules/<名前>/（ほかの出来事）。shared の領域は出来事を持たない
 */
const RULES_AREAS = NESTED_AREAS.flatMap((area) => [
  `${area}rules/`,
  `${area}rules/*/`,
]);
/** rules の各領域に置けるファイル。domain と同じ考え方で、独自の概念は名前で 1 つずつ許す */
const RULES_FILES = RULES_AREAS.flatMap((area) =>
  ["index", "spec", "test", "fixture"].map((name) => `${area}${name}.ts`),
);
const GAME_RULES = "domain/game/rules";
const BOSS = "domain/game/sub-domains/floor/sub-domains/boss";
const SHOP = "domain/game/sub-domains/floor/sub-domains/shop";
const RULES_CONCEPTS = [
  `${BOSS}/rules/fight/moves.ts`,
  `${SHOP}/rules/stock.ts`,
  `${GAME_RULES}/skill/martial.ts`,
  ...[
    "descend",
    "enemy-turn",
    "finish",
    "floor",
    "scatter",
    "spawn",
    "start",
  ].map((name) => `${GAME_RULES}/turn/${name}.ts`),
];
/**
 * rules/shared に置ける物。いくつもの領域が使う「状態への書き方」（ログ・起きたこと・体力・ボスの戦いの状態を
 * 入れ替える）だけを 1 つずつ許す。2 か所以上が使う処理をすべてここに集めるのではない。
 * 戦い・状態異常のような手番の処理はそれぞれの領域に置く
 */
const RULES_SHARED_CONSTANTS = ["LOG_LIMIT"];
const RULES_SHARED_FUNCTIONS = [
  "setPlayerHp",
  "withBoss",
  "withEvents",
  "withLog",
];
const DOMAIN_CONCEPTS = [
  "domain/game/action.ts",
  "domain/game/save.ts",
  "domain/game/shared/item/defs.ts",
  "domain/game/sub-domains/floor/sub-domains/boss/parts.ts",
  "domain/game/sub-domains/floor/sub-domains/enemy/drops.ts",
  "domain/game/sub-domains/floor/sub-domains/enemy/footprint.ts",
  "domain/game/sub-domains/floor/sub-domains/enemy/stats.ts",
];

const sameLayer = [{ from: "./*.ts" }, { from: "../*/*.ts" }];
const domain = [{ from: "../../domain/**/*.ts" }];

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

/** domain の深さ（sub-domains のくり返しの段数）。game・workshop は 0、その子は 1、孫は 2 */
const DOMAIN_LEVELS = [0, 1, 2];
const up = (n: number): string => "../".repeat(n);

/**
 * level 段目の親子の領域が読めるもの: 自分の領域・自分の子・自分と祖先の shared。
 * 祖先の領域は 2 段（../../）ごとにあり、いちばん上の domain/shared はさらに 1 段上にある
 */
const nestedImports = (level: number) => [
  { from: "./*.ts" },
  { from: "./sub-domains/*/*.ts" },
  ...Array.from({ length: level + 1 }, (_, i) => ({
    from: i === 0 ? "./shared/*/*.ts" : `${up(2 * i)}shared/*/*.ts`,
  })),
  { from: `${up(2 * level + 1)}shared/*/*.ts` },
];

const nestedOverrides = DOMAIN_LEVELS.map((level) => ({
  excludeFiles: notLayerCode,
  files: [`src/domain/*/${"sub-domains/*/".repeat(level)}*.ts`],
  rules: {
    "file-contract/file-contract": contract({
      imports: nestedImports(level),
      role: level === 0 ? "domain の領域" : `domain の ${level} 段下の子の領域`,
    }),
  },
}));

/** shared の領域が読めるもの: 同じ shared と、それより上の shared だけ */
const sharedOverrides = [
  {
    excludeFiles: notLayerCode,
    files: ["src/domain/shared/**"],
    rules: {
      "file-contract/file-contract": contract({
        imports: [{ from: "./*.ts" }, { from: "../*/*.ts" }],
        role: "domain/shared（冒険と工房の両方が使う）",
      }),
    },
  },
  {
    excludeFiles: notLayerCode,
    files: ["src/domain/game/shared/**"],
    rules: {
      "file-contract/file-contract": contract({
        imports: [
          { from: "./*.ts" },
          { from: "../*/*.ts" },
          { from: "../../../shared/*/*.ts" },
        ],
        role: "domain/game/shared（冒険の中だけで使う）",
      }),
    },
  },
];
/** rules/ 以外が rules/ を読まないように、domain を読む glob から rules/ を引く */
const NOT_RULES = ["**/rules/**"];

/**
 * rules/ のファイルが読めるもの: 同じフォルダー・自分の下の rules/・上にある domain の全部と systems。
 * 深さがまちまちなので、上へたどる ../ は数を決めずに許し、上の層（store・入口）だけを外す
 */
const rulesImports = [
  { from: "./*.ts" },
  { from: "./*/*.ts" },
  { from: "../*.ts" },
  { from: "../**/*.ts", not: ["**/store/**", "**/src/index.ts"] },
];

const layerOverrides = [
  ...nestedOverrides,
  ...sharedOverrides,
  {
    excludeFiles: notLayerCode,
    files: ["src/systems/**"],
    rules: {
      "file-contract/file-contract": contract({
        imports: [
          ...sameLayer,
          { from: "../../domain/**/*.ts", not: NOT_RULES },
        ],
        role: "systems（生成・視界・探索）",
      }),
    },
  },
  {
    excludeFiles: notLayerCode,
    files: ["src/domain/**/rules/**"],
    rules: {
      "file-contract/file-contract": contract({
        imports: rulesImports,
        role: "rules（ターン処理）",
      }),
    },
  },
  {
    excludeFiles: notLayerCode,
    files: ["src/store/**"],
    rules: {
      "file-contract/file-contract": contract({
        imports: [...sameLayer, ...domain],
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
        imports: [{ from: "./domain/**/*.ts" }, { from: "./store/*/*.ts" }],
        role: "公開 API の入口（index.ts）",
      }),
    },
  },
];

/** ファイル種別ごとの契約。層の契約より後に書いて、同じファイルでは種別の契約を優先させる */
const fileKindOverrides = [
  {
    files: ["src/domain/game/types.ts"],
    rules: {
      "file-contract/file-contract": contract({
        declarations: ["type"],
        exports: [{ kind: "type" }],
        // 子の領域（bag・hero・floor・knowledge）は自分の型を types.ts に持ち、親の状態がそれを型だけ読んで束ねる。
        // 行動の型（action.ts）は隣のファイルに置く
        imports: [
          { from: "./*.ts", typeOnly: true },
          { from: "./sub-domains/*/types.ts", typeOnly: true },
          { from: "./shared/*/types.ts", typeOnly: true },
          { from: "../shared/*/types.ts", typeOnly: true },
        ],
        role: "ゲームの状態の型（game/types.ts）",
      }),
    },
  },
  {
    files: [`src/${GAME_RULES}/shared/index.ts`],
    rules: {
      "file-contract/file-contract": contract({
        exports: [
          ...RULES_SHARED_CONSTANTS.map((name) => ({
            kind: "constant" as const,
            name,
          })),
          ...RULES_SHARED_FUNCTIONS.map((name) => ({
            kind: "function" as const,
            name,
          })),
        ],
        imports: [
          { from: "../../*.ts", typeOnly: true },
          { from: "../../**/*.ts", not: NOT_RULES, typeOnly: true },
        ],
        role: "game/rules/shared（状態への書き方）",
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
        imports: rulesImports,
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
          { from: "./*/*.ts" },
          { from: "./*/**/*.ts" },
          { from: "../*.ts" },
          { from: "../**/*.ts" },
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
  jsPlugins: ["eslint-plugin-file-contract", "@kaidan/lint-plugin"],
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
    {
      // 出来事（rules/）には親子がない（1 つの処理をいくつもの領域が使う）代わりに、rules/ のフォルダーどうしで
      // 輪を作らない。ファイル単位では輪でなくても、フォルダーで見て A → B → A になれば報告する。テストは数えない
      files: ["src/domain/**/rules/**"],
      rules: {
        "kaidan/no-area-cycle": [
          "error",
          {
            ignore: ["fixture.ts", "spec.ts", "test.ts"],
            root: "src/domain",
            within: "rules",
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
