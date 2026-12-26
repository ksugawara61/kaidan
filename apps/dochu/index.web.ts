import { LoadSkiaWeb } from "@shopify/react-native-skia/lib/module/web";
import { registerRootComponent } from "expo";

// web では Skia の描画に CanvasKit（WASM）を使う。Skia のモジュールは読み込み時に
// CanvasKit を参照するので、先に WASM を読んでからアプリを import する。
// canvaskit.wasm は `pnpm web` / `pnpm build:web` が public/ にコピーする。
void LoadSkiaWeb({ locateFile: (file) => `/${file}` }).then(async () => {
  const { App } = await import("./src/app");
  registerRootComponent(App);
});
