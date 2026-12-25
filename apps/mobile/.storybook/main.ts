import { createRequire } from "node:module";
import { dirname } from "node:path";
import type { StorybookConfig } from "@storybook/react-native-web-vite";
import type { Plugin } from "vite";

// web の Skia は CanvasKit（WASM）で描く。canvaskit.wasm を Storybook の静的ファイルとして配り、
// preview.tsx の LoadSkiaWeb が iframe.html と同じ階層から読む（サブパスに置いても相対で解決できる）
const require = createRequire(import.meta.url);

const canvasKitDir = dirname(
  require.resolve("canvaskit-wasm/bin/full/canvaskit.wasm"),
);

const ASSET_REGISTRY = /^react-native(-web)?\/Libraries\/Image\/AssetRegistry$/;

/**
 * Skia の web 実装は require した画像（Metro の asset 番号）を
 * react-native/Libraries/Image/AssetRegistry で URL にする。react-native-web にはその道がないので、
 * react-native-web の AssetRegistry に向ける（vite の画像の import は URL の文字列なので、実際には通らない）
 */
const assetRegistry: Plugin = {
  enforce: "pre",
  name: "kaidan:asset-registry",
  resolveId: (id) =>
    ASSET_REGISTRY.test(id)
      ? require.resolve("react-native-web/dist/modules/AssetRegistry/index.js")
      : undefined,
};

const config: StorybookConfig = {
  framework: {
    // ref: https://storybook.js.org/docs/get-started/frameworks/react-native-web-vite
    name: "@storybook/react-native-web-vite",
    options: {
      modulesToTranspile: [
        "@shopify/react-native-skia",
        "react-native-gesture-handler",
        "react-native-reanimated",
        "react-native-worklets",
      ],
      pluginReactOptions: {
        babel: { plugins: ["react-native-worklets/plugin"] },
      },
    },
  },
  staticDirs: [{ from: canvasKitDir, to: "/" }],
  stories: ["../src/**/stories.tsx"],
  viteFinal: (viteConfig) => ({
    ...viteConfig,
    plugins: [...(viteConfig.plugins ?? []), assetRegistry],
  }),
};

export default config;
