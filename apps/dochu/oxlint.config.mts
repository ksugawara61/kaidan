import type { FileContractOptions } from "eslint-plugin-file-contract";
import { defineConfig } from "oxlint";

/**
 * 道中（横スクロールのアクション）のアプリの src の構成。apps/mobile（kaidan）と同じ role の名前で、
 * 今あるファイルに要る分だけを書いている。
 *
 * - app.tsx: ルート。フォントを読み、feature の画面を置くだけ
 * - features/<feature>/index.tsx: 画面。useService だけを import し、その結果を components に渡す
 * - features/<feature>/components/*.tsx: props だけで描く部品（Skia の描画も含む）。状態を持たない
 * - features/<feature>/service.ts: useService。ゲームの時計・入力・画像を持ち、@kaidan/dochu-core の step を呼ぶ
 * - features/<feature>/transform.ts: 描画のための純粋な計算（どの絵をどこに置くか）。テストできる
 * - features/<feature>/datasources/<name>/index.ts: 同梱の面（Tiled の JSON）を読む
 * - features/<feature>/sub-features/<name>/: 画面の一部（kaidan と同じ sub-features）。index.tsx・service.ts・
 *   transform.ts・spec.ts・test.ts を置ける。親から props で値を受け、祖先のファイル（components を除く）を import しない。
 *   Skia の Canvas で面を描く scene・その中で背景と地形を描く terrain・画面のボタンの pad がこれにあたる
 *
 * ゲームのルール（動き・当たり判定）は @kaidan/dochu-core に置き、アプリには書かない。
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

const root = (file: string) => [`src/features/*/${file}`];
/** sub-feature（何段入れ子でも）の中のファイル */
const sub = (file: string) => [`src/features/*/**/sub-features/*/${file}`];
const feature = (file: string) => [...root(file), ...sub(file)];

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
          { from: "react-native-safe-area-context" },
          {
            from: "react-native-gesture-handler",
            names: ["GestureHandlerRootView"],
          },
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
        exports: [{ annotation: ["FC"], kind: "function" }],
        imports: [
          { from: "react", typeOnly: true },
          { from: "react-native", names: ["StyleSheet", "View"] },
          { from: "./components/*" },
          { from: "./sub-features/*" },
          // 状態・画像・ハンドラーはすべて useService から受け取る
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
        exports: [{ annotation: ["FC<Props>"], kind: "function" }],
        imports: [
          { from: "react", typeOnly: true },
          { from: "react-native", names: ["StyleSheet", "View"] },
          {
            from: "@shopify/react-native-skia",
            names: ["Canvas", "Group", "LinearGradient", "Path", "Rect", "vec"],
          },
          // 祖先の feature の components（sub-feature どうしで共有する部品）だけを使える
          { from: "../**/components/*", not: ["**/*/components/*"] },
          { from: "./sub-features/*" },
          { from: "./service", names: ["useService", "Params"] },
        ],
        role: "sub-feature の画面（sub-features/*/index.tsx）",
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
          { from: "@kaidan/dochu-core", typeOnly: true },
          // 絵（同梱の PNG）を Skia の画像として読む
          { from: "@shopify/react-native-skia", names: ["useImage"] },
          { from: "@shopify/react-native-skia", typeOnly: true },
          // 画面のボタンは指ごとに受ける（同時押しのため）
          { from: "react-native-gesture-handler", names: ["Gesture"] },
          { from: "./transform", names: ["transform*"] },
          { from: "./sub-features/*/service", typeOnly: true },
        ],
        role: "sub-feature の service.ts",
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
            annotation: ["FC<Props>", "FC<*View>"],
            kind: "function",
            propFunctions: ["on*"],
          },
        ],
        imports: [
          { from: "react", typeOnly: true },
          {
            from: "react-native",
            names: ["Pressable", "StyleSheet", "Text", "View"],
          },
          // 面は Skia で描く。絵はタイルセットやコマの並びから Atlas でまとめて切り出す
          {
            from: "@shopify/react-native-skia",
            names: [
              "Atlas",
              "Canvas",
              "FilterMode",
              "Group",
              "LinearGradient",
              "MipmapMode",
              "Path",
              "Rect",
              "Skia",
              "SkImage",
              "rect",
              "vec",
            ],
          },
          { from: "@kaidan/dochu-core", typeOnly: true },
          // 押し具合は gesture で受ける（Pressable は同時に 1 つしか押せない）
          {
            from: "react-native-gesture-handler",
            names: ["GestureDetector", "GestureType"],
          },
          { from: "../transform", typeOnly: true },
          { from: "../sub-features/**/transform", typeOnly: true },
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
        ],
        imports: [
          { from: "react" },
          { from: "react-native", typeOnly: true },
          // web では手応え（expo-haptics）を鳴らさず、代わりにキーボードを使えるようにする
          { from: "react-native", names: ["Platform"] },
          { from: "expo-haptics" },
          { from: "@shopify/react-native-skia", names: ["useImage"] },
          {
            from: "@kaidan/dochu-core",
            names: ["newGame", "NO_INPUT", "step", "TUNING"],
          },
          { from: "@kaidan/dochu-core", typeOnly: true },
          { from: "./datasources/*" },
          { from: "./transform", names: ["transform*"] },
          { from: "./transform", typeOnly: true },
          // 子の sub-feature が受け取る props の形
          { from: "./sub-features/*/service", typeOnly: true },
        ],
        role: "feature の service.ts",
      }),
    },
  },
  {
    files: feature("transform.ts"),
    rules: {
      "file-contract/file-contract": contract({
        // 非公開の関数は置かない。計算はすべて transform* として export し、テストする
        declarations: ["constant", "type"],
        exports: [
          {
            kind: "function",
            name: "transform*",
            optionsParam: { maxProperties: 3 },
            params: [{ from: "@kaidan/dochu-core" }],
          },
          { kind: "type", name: "*View" },
        ],
        imports: [
          { from: "@kaidan/dochu-core", typeOnly: true },
          // 子の sub-feature の計算を組み合わせて、親の形を作る（親から子への向きだけ）
          { from: "./sub-features/*/transform" },
        ],
        role: "transform.ts（描画のための純粋な計算）",
      }),
    },
  },
  {
    files: root("datasources/*/index.ts"),
    rules: {
      "file-contract/file-contract": contract({
        declarations: ["constant", "type"],
        exports: [{ kind: "function", name: "get*Data" }],
        imports: [
          {
            from: "@kaidan/dochu-core",
            names: ["parseTiled", "Stage", "TiledMap"],
          },
          // 同梱の面（scripts/stage.mjs が作り、Tiled で直せる）
          { from: "../../../../../assets/stages/*.json" },
        ],
        role: "feature の datasource（同梱の面）",
      }),
    },
  },
  {
    files: feature("spec.ts"),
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
    files: feature("test.ts"),
    rules: {
      "file-contract/file-contract": contract({
        cognitiveComplexity: undefined,
        declarations: ["constant", "function"],
        exports: [],
        imports: [
          { from: "vitest" },
          { from: "spec-contract/vitest", names: ["specIt"] },
          // 状態は core で作って渡す（transform は core の値を import できない）
          { from: "@kaidan/dochu-core" },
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
  ignorePatterns: [
    "index.ts",
    "index.web.ts",
    "*.config.js",
    "*.config.ts",
    "*.config.mts",
  ],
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
              "features/*/datasources/*/index.ts",
              // 部品は feature 直下にだけ置き、sub-features で共有する
              "features/*/components/*.tsx",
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
      files: feature("index.tsx"),
      rules: { "kaidan/no-multiple-feature-exports": "error" },
    },
    {
      // sub-feature の名前に親の名前を繰り返さず、component 名をディレクトリ名に揃える
      files: sub("index.tsx"),
      rules: { "kaidan/no-redundant-sub-feature-name": "error" },
    },
    {
      files: feature("test.ts"),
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
  },
});
