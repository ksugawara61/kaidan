import { fileURLToPath } from "node:url";
import type { StorybookConfig } from "@storybook/react-native-web-vite";
import { mergeConfig } from "vite";

const config: StorybookConfig = {
  // ボードと画面へのコメント。静的な書き出し（GitHub Pages の preview）では、ボードはブラウザの localStorage に保存する
  addons: ["storybook-addon-canvas-comments"],
  framework: {
    // ref: https://storybook.js.org/docs/get-started/frameworks/react-native-web-vite
    name: "@storybook/react-native-web-vite",
    options: {
      modulesToTranspile: [
        "react-native-gesture-handler",
        "react-native-reanimated",
        "react-native-worklets",
      ],
      pluginReactOptions: {
        babel: { plugins: ["react-native-worklets/plugin"] },
      },
    },
  },
  stories: ["../src/**/stories.tsx"],
  // @/shared/features などの import を tsconfig の paths で解決する（Metro は Expo が既定で解決する）。
  // AsyncStorage は iframe ごとのメモリーに差し替える（理由は async-storage.ts）
  viteFinal: (vite) =>
    mergeConfig(vite, {
      resolve: {
        alias: [
          {
            find: /^@react-native-async-storage\/async-storage$/,
            replacement: fileURLToPath(
              new URL("./async-storage.ts", import.meta.url),
            ),
          },
        ],
        tsconfigPaths: true,
      },
    }),
};

export default config;
