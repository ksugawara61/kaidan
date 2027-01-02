import type { FC } from "react";
import { StyleSheet, View } from "react-native";
import { Bestiary } from "../bestiary";
import { Dungeon } from "../dungeon";
import { Workshop } from "../workshop";
import { Dungeons } from "./components/dungeons";
import { Jobs } from "./components/jobs";
import { Records } from "./components/records";
import { Result } from "./components/result";
import { Title } from "./components/title";
import { useService } from "./service";
import { Hunt } from "./sub-features/hunt";

/**
 * タイトル・ダンジョンを選ぶ・職業を選ぶ・冒険・記録・工房・討伐図鑑を切り替える。冒険の画面は入り直すたびに作り直し、
 * 終わったら結果を重ねる（ボスを倒したときは、結果の前に討伐レポートを出す）
 */
export const Home: FC = () => {
  const s = useService();

  return (
    <View style={styles.root}>
      {s.screen === "title" && (
        <Title
          canContinue={s.canContinue}
          onStart={s.handleStart}
          onContinue={s.handleContinue}
          onRecords={s.handleRecords}
          onWorkshop={s.handleWorkshop}
          onBestiary={s.handleBestiary}
        />
      )}
      {s.screen === "workshop" && <Workshop onBack={s.handleTitle} />}
      {s.screen === "bestiary" && <Bestiary onBack={s.handleTitle} />}
      {s.screen === "dungeons" && (
        <Dungeons
          {...s.dungeons}
          onPick={s.handlePickDungeon}
          onBack={s.handleTitle}
        />
      )}
      {s.screen === "jobs" && (
        <Jobs {...s.jobs} onPick={s.handlePickJob} onBack={s.handleTitle} />
      )}
      {s.screen === "records" && (
        <Records
          lines={s.records.lines}
          onRetry={s.handleRetryRecord}
          onBack={s.handleTitle}
        />
      )}
      {s.screen === "play" && (
        <Dungeon key={s.entry.nonce} {...s.entry} onFinish={s.handleFinish} />
      )}
      {s.screen === "play" && s.result && (
        <Hunt record={s.finished}>
          <Result
            {...s.result}
            onRetry={s.handleRetry}
            onTitle={s.handleTitle}
          />
        </Hunt>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  root: { flex: 1 },
});
