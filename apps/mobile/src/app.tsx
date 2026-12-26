import { useFonts } from "expo-font";
import { StatusBar } from "expo-status-bar";
import type { FC } from "react";
import { StyleSheet } from "react-native";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { SafeAreaProvider, SafeAreaView } from "react-native-safe-area-context";
import { Home } from "./features/home";

/**
 * ドット風の日本語フォント（DotGothic16、SIL OFL 1.1）。ゲームで使う文字だけに絞ったもの（scripts/font-subset.py）。
 * 画面の部品は fontFamily に "DotGothic16" を指定して使う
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
        <SafeAreaView style={styles.root}>
          <StatusBar style="light" />
          {(loaded || error) && <Home />}
        </SafeAreaView>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
};

const styles = StyleSheet.create({
  root: { backgroundColor: "#0b0b10", flex: 1 },
});
