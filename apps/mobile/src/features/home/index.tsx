import type { FC } from "react";
import { StyleSheet, View } from "react-native";
import { Dungeon } from "../dungeon";
import { Workshop } from "../workshop";
import { Dungeons } from "./components/dungeons";
import { Jobs } from "./components/jobs";
import { Records } from "./components/records";
import { Result } from "./components/result";
import { Title } from "./components/title";
import { useService } from "./service";

/** タイトル・ダンジョンを選ぶ・職業を選ぶ・冒険・記録・工房を切り替える。冒険の画面は入り直すたびに作り直し、終わったら結果を重ねる */
export const Home: FC = () => {
  const {
    screen,
    canContinue,
    entry,
    dungeons,
    jobs,
    records,
    handleStart,
    handlePickDungeon,
    handlePickJob,
    handleContinue,
    handleRecords,
    handleWorkshop,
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
          onWorkshop={handleWorkshop}
        />
      )}
      {screen === "workshop" && <Workshop onBack={handleTitle} />}
      {screen === "dungeons" && (
        <Dungeons
          {...dungeons}
          onPick={handlePickDungeon}
          onBack={handleTitle}
        />
      )}
      {screen === "jobs" && (
        <Jobs {...jobs} onPick={handlePickJob} onBack={handleTitle} />
      )}
      {screen === "records" && (
        <Records
          lines={records.lines}
          onRetry={handleRetryRecord}
          onBack={handleTitle}
        />
      )}
      {screen === "play" && (
        <Dungeon key={entry.nonce} {...entry} onFinish={handleFinish} />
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
