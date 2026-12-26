import type { Decorator, Preview } from "@storybook/react";
import { loadAsync } from "expo-font";
import { StyleSheet } from "react-native";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { SafeAreaProvider } from "react-native-safe-area-context";

// アプリ（src/app.tsx）と同じドット風のフォントを、ストーリーを描く前に読み込む
await loadAsync({
  DotGothic16: new URL(
    "../assets/fonts/DotGothic16-subset.ttf",
    import.meta.url,
  ).href,
});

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
