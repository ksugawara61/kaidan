import { StatusBar } from "expo-status-bar";
import type { FC } from "react";
import { StyleSheet } from "react-native";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { SafeAreaProvider, SafeAreaView } from "react-native-safe-area-context";
import { Home } from "./features/home";

export const App: FC = () => (
  <GestureHandlerRootView style={styles.root}>
    <SafeAreaProvider>
      <SafeAreaView style={styles.root}>
        <StatusBar style="light" />
        <Home />
      </SafeAreaView>
    </SafeAreaProvider>
  </GestureHandlerRootView>
);

const styles = StyleSheet.create({
  root: { backgroundColor: "#0b0b10", flex: 1 },
});
