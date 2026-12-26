import type { FC } from "react";
import { StyleSheet, View } from "react-native";
import { Frame } from "./frame";
import { GameText } from "./game-text";

type Props = {
  /** かかっている状態異常の名前（眠り・混乱 など） */
  conditions: readonly string[];
  /** 直近のログ（古い順）。いちばん下が最新 */
  log: readonly string[];
};

/**
 * 盤面の左上に重ねる状態異常とログ。半透明の枠に入れる。盤面の大きさを変えないので、
 * 行が増えても盤面や操作ボタンがずれない。触れても下の盤面のスワイプを邪魔しない
 */
export const LogOverlay: FC<Props> = ({ conditions, log }) => (
  <View style={styles.root}>
    {conditions.length > 0 && (
      <View style={styles.conditions}>
        <GameText size={12} color="#e2b8ff">
          {conditions.join("・")}
        </GameText>
      </View>
    )}
    {log.length > 0 && (
      <Frame translucent>
        {log.map((line, i) => (
          <GameText
            key={`${i}:${line}`}
            size={12}
            color={i === log.length - 1 ? "#f4f1e6" : "#9c9ab0"}
          >
            {line}
          </GameText>
        ))}
      </Frame>
    )}
  </View>
);

const styles = StyleSheet.create({
  root: { alignItems: "stretch", flex: 1, gap: 4, pointerEvents: "none" },
  conditions: {
    alignSelf: "flex-start",
    backgroundColor: "rgba(40, 12, 60, 0.8)",
    borderColor: "#000000",
    borderRadius: 3,
    borderWidth: 1,
    paddingHorizontal: 6,
  },
});
