import { LoadSkiaWeb } from "@shopify/react-native-skia/lib/module/web";
import type { Decorator, Preview } from "@storybook/react";
import { StyleSheet } from "react-native";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { SafeAreaProvider } from "react-native-safe-area-context";

// アプリの index.web.ts と同じく、Skia のモジュールが CanvasKit を参照する前に WASM を読む。
// ストーリーのファイルは preview の評価が終わってから読み込まれる
await LoadSkiaWeb({ locateFile: (file) => file });

/** アプリのルート（src/app.tsx）と同じ Provider と背景色で包む */
const withAppRoot: Decorator = (Story) => (
  <GestureHandlerRootView style={styles.root}>
    <SafeAreaProvider>
      <Story />
    </SafeAreaProvider>
  </GestureHandlerRootView>
);

const styles = StyleSheet.create({
  root: { backgroundColor: "#0b0b10", flex: 1 },
});

const preview: Preview = {
  decorators: [withAppRoot],
  parameters: { layout: "fullscreen" },
};

export default preview;
