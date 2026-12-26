import type { FC } from "react";
import { StyleSheet, View } from "react-native";
import { Dungeon } from "../dungeon";
import { Records } from "./components/records";
import { Result } from "./components/result";
import { Title } from "./components/title";
import { useService } from "./service";

/** タイトル・冒険・記録を切り替える。冒険の画面は入り直すたびに作り直し、終わったら結果を重ねる */
export const Home: FC = () => {
  const {
    screen,
    canContinue,
    entry,
    records,
    handleStart,
    handleContinue,
    handleRecords,
    handleTitle,
    result,
    handleRetry,
    handleRetryRecord,
    handleFinish,
  } = useService();

  return (
    <View style={styles.root}>
      {screen === "title" && (
        <Title
          canContinue={canContinue}
          onStart={handleStart}
          onContinue={handleContinue}
          onRecords={handleRecords}
        />
      )}
      {screen === "records" && (
        <Records
          lines={records.lines}
          onRetry={handleRetryRecord}
          onBack={handleTitle}
        />
      )}
      {screen === "play" && (
        <Dungeon key={entry.nonce} seed={entry.seed} onFinish={handleFinish} />
      )}
      {screen === "play" && result && (
        <Result {...result} onRetry={handleRetry} onTitle={handleTitle} />
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  root: { flex: 1 },
});
