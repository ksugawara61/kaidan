import { useFonts } from "expo-font";
import { StatusBar } from "expo-status-bar";
import type { FC } from "react";
import { StyleSheet } from "react-native";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { SafeAreaProvider, SafeAreaView } from "react-native-safe-area-context";
import { Road } from "./features/road";

/**
 * ドット風の日本語フォント（DotGothic16、SIL OFL 1.1）。ゲームで使う文字だけに絞ったもの
 * （apps/mobile/scripts/font-subset.py が kaidan と道中の両方の文字で作る）
 */
const FONTS = {
  DotGothic16: require("../assets/fonts/DotGothic16-subset.ttf"),
};

export const App: FC = () => {
  // 読み込みに失敗したときは端末の標準のフォントのまま始める
  const [loaded, error] = useFonts(FONTS);

  return (
    <GestureHandlerRootView style={styles.root}>
      <SafeAreaProvider>
        <SafeAreaView style={styles.root} edges={["left", "right"]}>
          <StatusBar hidden />
          {(loaded || error) && <Road />}
        </SafeAreaView>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
};

const styles = StyleSheet.create({
  root: { backgroundColor: "#1a1424", flex: 1 },
});
