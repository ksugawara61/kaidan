import type { Decorator, Preview } from "@storybook/react";
import { StyleSheet } from "react-native";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { SafeAreaProvider } from "react-native-safe-area-context";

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
