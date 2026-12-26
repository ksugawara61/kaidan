import { LoadSkiaWeb } from "@shopify/react-native-skia/lib/module/web";
import { registerRootComponent } from "expo";

// web では Skia の描画に CanvasKit（WASM）を使う。Skia のモジュールは読み込み時に
// CanvasKit を参照するので、先に WASM を読んでからアプリを import する。
// canvaskit.wasm は `pnpm web` / `pnpm build:web` が public/ にコピーする。
// サブパスに置くとき（GitHub Pages）は、書き出しの EXPO_PUBLIC_BASE_URL の下から読む。
const BASE_URL = process.env.EXPO_PUBLIC_BASE_URL ?? "";
void LoadSkiaWeb({ locateFile: (file) => `${BASE_URL}/${file}` }).then(
  async () => {
    const { App } = await import("./src/app");
    registerRootComponent(App);
  },
);
