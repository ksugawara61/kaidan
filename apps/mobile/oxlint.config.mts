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
 * - features/<feature>/service.ts: useService。状態を持ち、@kaidan/core の step を呼ぶ
 * - features/<feature>/transform.ts: 描画のための純粋な計算。React Native に依存しないのでテストできる
 * - features/<feature>/scene/*.tsx: three.js（react-three-fiber）で描く 3D の盤面の部品。
 *   毎フレームの補間や演出は React を再描画せず useFrame と ref で動かすので、components と違い hook を呼べる
 * - features/<feature>/scene/transform.ts: 3D の盤面のための純粋な計算（transform.ts と同じ決まり）
 * - features/<feature>/scene/effects.ts: 1 手の前後の差から組み立てる演出の純粋な計算（同じ決まり）
 * - features/<feature>/scene/projectiles.ts: 矢・投げた物・杖の魔法が飛ぶ線の純粋な計算（effects.ts と同じ決まり）
 * - features/<feature>/datasources/<name>/index.ts: 端末への保存（get*Data・set*Data）
 * - features/<feature>/stories.tsx: 画面の Storybook。セーブを置いてから画面を描く（VRT もこれを撮る）
 * - features/<feature>/sub-features/<name>/: 画面の一部（curio の sub-features と同じ）。
 *   feature 直下と同じ名前のファイル（index.tsx・service.ts・transform.ts・spec.ts・test.ts など）だけを置き、
 *   その中にさらに sub-features を入れ子にできる。components は feature 直下にだけ置き、sub-feature はそれを使う。
 *   sub-feature は親から props で値を受け、祖先のファイル（components を除く）を import しない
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

/** transform.ts と scene/transform.ts の共通の決まり */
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
          { from: "./scene/board3d", names: ["Board3D"] },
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
    files: sub("index.tsx"),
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
          { from: "react-native", names: ["StyleSheet", "View"] },
          // 祖先の feature の components（sub-feature どうしで共有する部品）だけを使える
          { from: "../**/components/*", not: ["**/*/components/*"] },
          { from: "./sub-features/*" },
          { from: "./service", names: ["useService"] },
        ],
        role: "sub-feature の画面（sub-features/*/index.tsx）",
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
          // three.js に渡す画像の URI を、同梱の画像から引く
          { from: "expo-asset", names: ["Asset"] },
          {
            from: "@kaidan/core",
            names: ["newGame", "recordRun", "step", "summarizeGame"],
          },
          { from: "@kaidan/core", typeOnly: true },
          { from: "./datasources/*" },
          { from: "./transform", names: ["transform*"] },
          { from: "./scene/transform", names: ["transform*"] },
          { from: "./scene/effects", names: ["transform*"] },
        ],
        role: "feature の service.ts",
      }),
    },
  },
  {
    files: sub("service.ts"),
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
          { from: "@kaidan/core", typeOnly: true },
          { from: "./transform", names: ["transform*"] },
        ],
        role: "sub-feature の service.ts",
      }),
    },
  },
  {
    files: feature("transform.ts"),
    rules: {
      "file-contract/file-contract": contract({
        ...TRANSFORM,
        imports: [
          { from: "@kaidan/core", typeOnly: true },
          { from: "react-native-gesture-handler", typeOnly: true },
        ],
        role: "transform.ts（描画のための純粋な計算）",
      }),
    },
  },
  {
    files: root("scene/transform.ts"),
    rules: {
      "file-contract/file-contract": contract({
        ...TRANSFORM,
        imports: [
          { from: "@kaidan/core", typeOnly: true },
          // キャラクターの絵の番号は transform.ts に置く
          { from: "../transform", names: ["transform*"] },
        ],
        role: "feature の scene/transform.ts（3D の盤面と演出のための純粋な計算）",
      }),
    },
  },
  {
    files: [...root("scene/effects.ts"), ...root("scene/projectiles.ts")],
    rules: {
      "file-contract/file-contract": contract({
        ...TRANSFORM,
        imports: [
          { from: "@kaidan/core", typeOnly: true },
          { from: "../transform", names: ["transform*"] },
          { from: "./transform", typeOnly: true },
          // 飛ぶ物の線は scene/projectiles.ts に分けている
          { from: "./projectiles", names: ["transform*"] },
        ],
        role: "feature の scene/effects.ts（1 手の前後の差から組み立てる演出の純粋な計算）",
      }),
    },
  },
  {
    files: root("scene/*.tsx"),
    rules: {
      "file-contract/file-contract": contract({
        declarations: ["constant", "type"],
        exports: [{ annotation: ["FC<Props>"], kind: "function" }],
        imports: [
          { from: "react" },
          { from: "three" },
          {
            from: "@react-three/fiber",
            names: ["Canvas", "useFrame", "useLoader", "useThree"],
          },
          // 端末の「視差効果を減らす」設定を見て、待機の揺れを止める
          { from: "react-native-reanimated", names: ["useReducedMotion"] },
          { from: "./transform", typeOnly: true },
          { from: "./*" },
        ],
        role: "feature の 3D の部品（scene/*.tsx）",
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
            names: ["serialize", "deserialize", "GameState", "RunRecord"],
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
            ],
          },
          { from: "./datasources/*", names: ["set*Data"] },
          { from: "." },
        ],
        role: "feature の Storybook（stories.tsx）",
      }),
    },
  },
  {
    files: [...feature("spec.ts"), ...root("scene/spec.ts")],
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
    files: [...feature("test.ts"), ...root("scene/test.ts")],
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
          { from: "./scene/transform", names: ["transform*"] },
          { from: "./scene/effects", names: ["transform*"] },
          { from: "./effects", names: ["transform*"] },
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
              "features/*/scene/*.tsx",
              "features/*/scene/transform.ts",
              "features/*/scene/effects.ts",
              "features/*/scene/projectiles.ts",
              "features/*/scene/spec.ts",
              "features/*/scene/test.ts",
            ],
            locale: "ja",
            scope: "src",
          },
        ],
      },
    },
    {
      // 画面は useService を 1 回呼んで描くだけにする（hook・ハンドラーは service.ts へ）
      files: [...feature("index.tsx"), ...root("components/*.tsx")],
      rules: {
        "kaidan/no-handler-in-component": "error",
        "kaidan/no-inline-handler-logic": "error",
        "kaidan/only-use-service-hooks": "error",
      },
    },
    {
      // feature・sub-feature の index.tsx は 1 つの component だけを export する
      files: feature("index.tsx"),
      rules: { "kaidan/no-multiple-feature-exports": "error" },
    },
    {
      // sub-feature の名前に親の名前を繰り返さず、component 名をディレクトリ名に揃える
      files: sub("index.tsx"),
      rules: { "kaidan/no-redundant-sub-feature-name": "error" },
    },
    {
      files: [...feature("test.ts"), ...root("scene/test.ts")],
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
