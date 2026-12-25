import { LoadSkiaWeb } from "@shopify/react-native-skia/lib/module/web";
import { registerRootComponent } from "expo";

// web では Skia の描画に CanvasKit（WASM）を使う。Skia のモジュールは読み込み時に
// CanvasKit を参照するので、先に WASM を読んでからアプリを import する。
// canvaskit.wasm は `pnpm web` / `pnpm build:web` が public/ にコピーする。
// サブパスに置くときは app.config.js と同じ EXPO_PUBLIC_BASE_URL を前に付ける。
const baseUrl = process.env.EXPO_PUBLIC_BASE_URL ?? "";

void LoadSkiaWeb({ locateFile: (file) => `${baseUrl}/${file}` }).then(
  async () => {
    const { App } = await import("./src/app");
    registerRootComponent(App);
  },
);
