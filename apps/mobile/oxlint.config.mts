import type { FileContractOptions } from "eslint-plugin-file-contract";
import { defineConfig } from "oxlint";

/**
 * アプリの src の構成。curio の feature の role（index.tsx・components・service・transform・
 * datasources・spec・test）を、ゲームに要る分だけに絞って同じ名前で書いている。
 *
 * - app.tsx: ルート。Provider を並べて feature の画面を置くだけ
 * - features/<feature>/index.tsx: 画面。useService だけを import し、その結果を components に渡す。
 *   画面を切り替える feature（home）は、ほかの feature の画面も子として置く
 * - features/<feature>/components/*.tsx: props だけで描く部品。状態を持たない
 * - features/<feature>/service.ts: useService。@kaidan/core の store を作って行動を dispatch し、購読側（保存・手応え・記録）を置く
 * - features/<feature>/transform.ts: 描画のための純粋な計算。React Native に依存しないのでテストできる
 * - features/<feature>/datasources/<name>/index.ts: 端末への保存（get*Data・set*Data）
 * - features/<feature>/stories.tsx: 画面の Storybook。セーブを置いてから画面を描く（VRT もこれを撮る）
 * - features/<feature>/sub-features/<name>/: 画面の一部（curio の sub-features と同じ）。
 *   feature 直下と同じ名前のファイル（index.tsx・service.ts・transform.ts・spec.ts・test.ts など）だけを置き、
 *   その中にさらに sub-features を入れ子にできる。components は feature 直下にだけ置き、sub-feature はそれを使う。
 *   sub-feature は親から props で値を受け、祖先のファイル（components を除く）を import しない。
 *   three.js（react-three-fiber）の 3D の盤面の部品も sub-feature で、useFrame・ref などの hook は service.ts に置く
 * - shared/features/<name>/: 複数の sub-feature で使う部品（Sprite・TileBox）。sub-feature と同じ決まりで、@/shared/features/<name> で import する
 *
 * ゲームのルールは @kaidan/core に置き、アプリには書かない。
 */

const MAX_LINES = { max: 200, skipBlankLines: true, skipComments: true };
const MAX_LINES_PER_FUNCTION = {
  max: 60,
  skipBlankLines: true,
  skipComments: true,
};

const contract = (
  options: Omit<FileContractOptions, "locale">,
): ["error", FileContractOptions] => [
  "error",
  {
    cognitiveComplexity: 10,
    locale: "ja",
    maxLines: MAX_LINES,
    maxLinesPerFunction: MAX_LINES_PER_FUNCTION,
    ...options,
  },
];

/** feature 直下のファイル */
const root = (file: string) => [`src/features/*/${file}`];
/** sub-feature（何段入れ子でも）の中のファイル */
const sub = (file: string) => [`src/features/*/**/sub-features/*/${file}`];
/** feature 直下と sub-feature のどちらにもある決まった名前のファイル */
const feature = (file: string) => [...root(file), ...sub(file)];
/** shared/features の部品（とその中の sub-feature）のファイル */
const shared = (file: string) => [
  `src/shared/features/*/${file}`,
  `src/shared/features/*/**/sub-features/*/${file}`,
];

/** transform.ts の決まり */
const TRANSFORM = {
  // 非公開の関数は置かない。計算はすべて transform* として export し、テストする
  declarations: ["constant", "type"],
  exports: [
    {
      kind: "function",
      name: "transform*",
      optionsParam: { maxProperties: 2 },
      params: [
        { from: "@kaidan/core" },
        {
          from: "react-native-gesture-handler",
          names: ["*EventPayload"],
        },
      ],
      returns: ["*", "* | undefined"],
    },
    // components に渡す形（px に並べ終えた盤面など）
    { kind: "type", name: "*View" },
  ],
} satisfies Omit<FileContractOptions, "locale">;

const roleOverrides = [
  {
    files: ["src/app.tsx"],
    rules: {
      "file-contract/file-contract": contract({
        declarations: ["constant"],
        exports: [{ annotation: ["FC"], kind: "function", name: "App" }],
        imports: [
          { from: "react", typeOnly: true },
          { from: "react-native", names: ["StyleSheet"] },
          { from: "expo-status-bar" },
          { from: "expo-font", names: ["useFonts"] },
          {
            from: "react-native-gesture-handler",
            names: ["GestureHandlerRootView"],
          },
          { from: "react-native-safe-area-context" },
          { from: "./features/*" },
        ],
        role: "ルート（app.tsx）",
      }),
    },
  },
  {
    files: root("index.tsx"),
    rules: {
      "file-contract/file-contract": contract({
        declarations: ["constant"],
        exports: [
          {
            annotation: ["FC", "FC<Props>"],
            kind: "function",
            propFunctions: ["on*"],
          },
        ],
        imports: [
          { from: "react", typeOnly: true },
          {
            from: "react-native",
            names: ["ActivityIndicator", "StyleSheet", "View"],
          },
          { from: "react-native-gesture-handler", names: ["GestureDetector"] },
          { from: "./components/*" },
          { from: "./sub-features/*" },
          // 画面を切り替える feature は、ほかの feature の画面を子として置ける
          { from: "../*" },
          // 状態・hook・ジェスチャーはすべて useService から受け取る
          { from: "./service", names: ["useService"] },
        ],
        role: "feature の画面（index.tsx）",
      }),
    },
  },
  {
    files: [...sub("index.tsx"), ...shared("index.tsx")],
    rules: {
      "file-contract/file-contract": contract({
        declarations: ["constant", "type"],
        exports: [
          {
            annotation: ["FC", "FC<Props>"],
            kind: "function",
            propFunctions: ["on*"],
          },
        ],
        imports: [
          { from: "react", typeOnly: true },
          // 画像を読み終えるまで 3D の盤面を待つ
          { from: "react", names: ["Suspense"] },
          { from: "react-native", names: ["StyleSheet", "View"] },
          { from: "@react-three/fiber", names: ["Canvas"] },
          { from: "three", typeOnly: true },
          // 祖先の feature の components（sub-feature どうしで共有する部品）だけを使える
          { from: "../**/components/*", not: ["**/*/components/*"] },
          { from: "./sub-features/*" },
          // 複数の sub-feature で使う部品
          { from: "@/shared/features/*" },
          { from: "@/shared/features/*/transform", typeOnly: true },
          { from: "./service", names: ["useService"] },
        ],
        role: "sub-feature の画面（sub-features/*/index.tsx・shared/features/*/index.tsx）",
      }),
    },
  },
  {
    files: root("components/*.tsx"),
    rules: {
      "file-contract/file-contract": contract({
        declarations: ["constant", "type"],
        exports: [
          {
            annotation: ["FC<Props>"],
            kind: "function",
            propFunctions: ["on*"],
            propValues: { arrays: true, slots: ["children"] },
          },
        ],
        imports: [
          { from: "react", typeOnly: true },
          {
            from: "react-native",
            names: [
              "Image",
              // 登録の一覧など、盤面の部品の中から画面いっぱいに開く
              "Modal",
              "Pressable",
              "ScrollView",
              "StyleSheet",
              "Text",
              "TextInput",
              "View",
            ],
          },
          // バーの縮みやボタンの沈み込みを、hook を使わずに CSS トランジションで動かす
          { from: "react-native-reanimated", names: ["default"] },
          { from: "./*" },
        ],
        role: "feature の部品（components/*.tsx）",
      }),
    },
  },
  {
    files: root("service.ts"),
    rules: {
      "file-contract/file-contract": contract({
        declarations: ["constant", "type"],
        exports: [
          {
            kind: "function",
            name: "useService",
            returnFunctions: ["handle*"],
          },
          { kind: "type", name: "Params" },
        ],
        imports: [
          { from: "react" },
          { from: "react-native", typeOnly: true },
          // web では手応え（expo-haptics）を鳴らさないので、動いている環境を見る
          { from: "react-native", names: ["Platform"] },
          { from: "react-native-gesture-handler", names: ["Gesture"] },
          { from: "expo-haptics" },
          {
            from: "@kaidan/core",
            // 状態は store に持たせ、step は store の中から呼ぶ
            names: [
              "craftGear",
              "createGameStore",
              "EMPTY_STASH",
              "MATERIAL_DEFS",
              "newGame",
              "recordRun",
              "summarizeDungeons",
              "summarizeGame",
              "summarizeJobs",
              "summarizeWorkshop",
              "summarizeBestiary",
              "toggleGear",
            ],
          },
          { from: "@kaidan/core", typeOnly: true },
          { from: "./datasources/*" },
          { from: "./transform", names: ["transform*"] },
        ],
        role: "feature の service.ts",
      }),
    },
  },
  {
    files: [...sub("service.ts"), ...shared("service.ts")],
    rules: {
      "file-contract/file-contract": contract({
        // 3D の部品の動きの速さ・長さなどの定数を置ける
        declarations: ["constant", "type"],
        exports: [
          {
            kind: "function",
            name: "useService",
            returnFunctions: ["handle*"],
          },
          { kind: "type", name: "Params" },
        ],
        imports: [
          { from: "react" },
          { from: "@kaidan/core", typeOnly: true },
          // 3D の盤面の部品は、毎フレームの補間や演出を React を再描画せず useFrame と ref で動かす
          { from: "three" },
          {
            from: "@react-three/fiber",
            names: ["useFrame", "useLoader", "useThree"],
          },
          // 端末の「視差効果を減らす」設定を見て、待機の揺れを止める
          { from: "react-native-reanimated", names: ["useReducedMotion"] },
          // 討伐レポートの判・数字・印に合わせて震わせる。web では鳴らさないので、動いている環境を見る
          { from: "expo-haptics" },
          { from: "react-native", names: ["Platform"] },
          // three.js に渡す画像の URI を、同梱の画像から引く
          { from: "expo-asset", names: ["Asset"] },
          { from: "./transform", names: ["transform*"] },
          { from: "./transform", typeOnly: true },
          // 端末への保存（ショートカットの枠など、その sub-feature だけが使うもの）
          { from: "./datasources/*" },
          // 子の sub-feature が受け取る props の形を、親の props に組み込む
          { from: "./sub-features/*/service", typeOnly: true },
          { from: "@/shared/features/*/transform", typeOnly: true },
        ],
        role: "sub-feature の service.ts（shared/features も同じ）",
      }),
    },
  },
  {
    files: [...feature("transform.ts"), ...shared("transform.ts")],
    rules: {
      "file-contract/file-contract": contract({
        ...TRANSFORM,
        imports: [
          { from: "@kaidan/core", typeOnly: true },
          { from: "react-native-gesture-handler", typeOnly: true },
          // 子の sub-feature の計算を組み合わせて、親の形を作る（親から子への向きだけ）
          { from: "./sub-features/*/transform" },
          // 絵の番号と UV は shared/features/sprite に置く
          { from: "@/shared/features/*/transform" },
        ],
        role: "transform.ts（描画のための純粋な計算）",
      }),
    },
  },
  {
    files: feature("datasources/*/index.ts"),
    rules: {
      "file-contract/file-contract": contract({
        declarations: ["constant", "type"],
        exports: [
          { kind: "function", name: "get*Data" },
          { kind: "function", name: "set*Data" },
        ],
        imports: [
          { from: "@react-native-async-storage/async-storage" },
          {
            from: "@kaidan/core",
            names: [
              "serialize",
              "deserialize",
              "GameState",
              "RunRecord",
              "Job",
              "Shortcut",
              "bankRun",
              "parseStash",
              "Stash",
              "Loadout",
              // 討伐図鑑（冒険の記録から作り、倒したボスを足す）
              "Bestiary",
              "HuntReport",
              "loadBestiary",
              "recordHunt",
              "reportHunt",
            ],
          },
        ],
        role: "feature の datasource（端末への保存）",
      }),
    },
  },
  {
    files: feature("stories.tsx"),
    rules: {
      "file-contract/file-contract": contract({
        // ストーリーは決まった GameState をセーブに置いてから画面を描く。その状態を作る関数を置ける
        declarations: ["constant", "function", "type"],
        defaultExport: true,
        exports: [{ annotation: ["Story"], kind: "constant" }],
        imports: [
          { from: "@storybook/react", typeOnly: true },
          {
            from: "@kaidan/core",
            names: [
              "GOAL_DEPTH",
              "GameState",
              "RunRecord",
              "newGame",
              "replay",
              "step",
              // 画面の一部（sub-features）は、状態をまとめた値を渡して描く
              "summarizeGame",
            ],
          },
          { from: "./datasources/*", names: ["set*Data"] },
          { from: "." },
        ],
        // 決まった状態を組み立てる fixture が多いので、テスト（test.ts）と同じ 300 行まで
        maxLines: { max: 300, skipBlankLines: true, skipComments: true },
        role: "feature の Storybook（stories.tsx）",
      }),
    },
  },
  {
    files: [...feature("spec.ts"), ...shared("spec.ts")],
    rules: {
      "file-contract/file-contract": contract({
        declarations: ["constant"],
        exports: [{ call: ["defineSpec"], kind: "constant", name: "spec" }],
        imports: [{ from: "spec-contract", names: ["defineSpec"] }],
        role: "feature の仕様（spec.ts）",
      }),
    },
  },
  {
    files: [...feature("test.ts"), ...shared("test.ts")],
    rules: {
      "file-contract/file-contract": contract({
        cognitiveComplexity: undefined,
        declarations: ["constant", "function"],
        exports: [],
        imports: [
          { from: "vitest" },
          { from: "spec-contract/vitest", names: ["specIt"] },
          { from: "@kaidan/core", typeOnly: true },
          { from: "./spec" },
          { from: "./transform", names: ["transform*"] },
          { from: "./transform", typeOnly: true },
        ],
        maxLines: { max: 300, skipBlankLines: true, skipComments: true },
        maxLinesPerFunction: undefined,
        role: "feature のテスト（test.ts）",
        sideEffects: ["describe", "specIt", "specIt.each"],
      }),
    },
  },
];

export default defineConfig({
  categories: { correctness: "error", suspicious: "warn" },
  ignorePatterns: ["index.ts", "*.config.js", "*.config.ts", "*.config.mts"],
  jsPlugins: ["eslint-plugin-file-contract", "@kaidan/lint-plugin"],
  overrides: [
    {
      files: ["src/**"],
      rules: {
        complexity: ["error", 10],
        "file-contract/allowed-files": [
          "error",
          {
            allowed: [
              "app.tsx",
              // feature 直下と sub-features（何段でも）に、同じ名前のファイルだけを置ける
              "features/*/*(sub-features/*/)index.tsx",
              "features/*/*(sub-features/*/)service.ts",
              "features/*/*(sub-features/*/)transform.ts",
              "features/*/*(sub-features/*/)spec.ts",
              "features/*/*(sub-features/*/)test.ts",
              "features/*/*(sub-features/*/)stories.tsx",
              "features/*/*(sub-features/*/)datasources/*/index.ts",
              // 部品は feature 直下にだけ置き、sub-features で共有する
              "features/*/components/*.tsx",
              // 複数の sub-feature で使う部品も、sub-feature と同じ名前のファイルだけを置ける
              "shared/features/*/*(sub-features/*/)index.tsx",
              "shared/features/*/*(sub-features/*/)service.ts",
              "shared/features/*/*(sub-features/*/)transform.ts",
              "shared/features/*/*(sub-features/*/)spec.ts",
              "shared/features/*/*(sub-features/*/)test.ts",
            ],
            locale: "ja",
            scope: "src",
          },
        ],
      },
    },
    {
      // 画面は useService を 1 回呼んで描くだけにする（hook・ハンドラーは service.ts へ）
      files: [
        ...feature("index.tsx"),
        ...shared("index.tsx"),
        ...root("components/*.tsx"),
      ],
      rules: {
        "kaidan/no-handler-in-component": "error",
        "kaidan/no-inline-handler-logic": "error",
        "kaidan/only-use-service-hooks": "error",
      },
    },
    {
      // feature・sub-feature の index.tsx は 1 つの component だけを export する
      files: [...feature("index.tsx"), ...shared("index.tsx")],
      rules: { "kaidan/no-multiple-feature-exports": "error" },
    },
    {
      // sub-feature の名前に親の名前を繰り返さず、component 名をディレクトリ名に揃える
      files: sub("index.tsx"),
      rules: { "kaidan/no-redundant-sub-feature-name": "error" },
    },
    {
      files: [...feature("test.ts"), ...shared("test.ts")],
      rules: {
        "vitest/no-standalone-expect": [
          "error",
          { additionalTestBlockFunctions: ["specIt", "specIt.each"] },
        ],
      },
    },
    ...roleOverrides,
  ],
  plugins: ["typescript", "unicorn", "import", "oxc", "react", "vitest"],
  rules: {
    "typescript/consistent-type-definitions": ["error", "type"],
    "typescript/no-explicit-any": "error",
    "typescript/no-non-null-assertion": "error",
    // 新しい JSX transform なので React を import しない
    "react/react-in-jsx-scope": "off",
    // expo-status-bar の style は文字列
    "react/style-prop-object": "off",
    // Gesture.Pan() など、gesture-handler の API は大文字で始まる
    "react/capitalized-calls": "off",
  },
});
