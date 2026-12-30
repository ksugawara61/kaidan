import type { FC } from "react";
import { StyleSheet, View } from "react-native";
import { GameButton } from "./game-button";
import { SkillButton } from "./skill-button";

type Props = {
  /** 冒険が終わった（押せなくする） */
  over: boolean;
  /** 足元。stairs なら「降りる」、item なら「拾う」を出す */
  spot: "stairs" | "item" | "none";
  /** attack は向いている方向を攻撃し（歩かない）、descend は階段を降り、pickup は足元の道具を拾う */
  onCommand: (type: "attack" | "descend" | "pickup") => void;
  /** 職業の技がある（攻撃のボタンの左に「技」を出す） */
  skills: boolean;
  /** 技の画面を開く */
  onSkills: () => void;
};

/**
 * 右下の攻撃（剣）のボタンと、その左の「技」（きらめき。技のある職業だけ）、階段の上なら「降りる」（下りの階段）、足元に道具があれば「拾う」（下向きの矢印と受け皿）。
 * その場所はどちらでもなくても空けておき、出ても攻撃のボタンがずれないようにする
 */
export const Actions: FC<Props> = ({
  over,
  spot,
  onCommand,
  skills,
  onSkills,
}) => (
  <View style={[styles.root, over && styles.disabled]}>
    <View style={styles.slot}>
      {spot === "stairs" && !over && (
        <GameButton
          icon="descend"
          rotate={0}
          accessibilityLabel="階段を降りる"
          size={52}
          tone="gold"
          active={false}
          disabled={false}
          iconSize={32}
          onPress={() => onCommand("descend")}
        />
      )}
      {spot === "item" && !over && (
        <GameButton
          icon="pickup"
          rotate={0}
          accessibilityLabel="足元の道具を拾う"
          size={52}
          tone="gold"
          active={false}
          disabled={false}
          iconSize={32}
          onPress={() => onCommand("pickup")}
        />
      )}
    </View>
    <View style={styles.row}>
      {skills && <SkillButton disabled={over} onPress={onSkills} />}
      <GameButton
        icon="attack"
        rotate={0}
        accessibilityLabel="向いている方向を攻撃する"
        size={80}
        tone="attack"
        active={false}
        disabled={over}
        iconSize={48}
        onPress={() => onCommand("attack")}
      />
    </View>
  </View>
);

const styles = StyleSheet.create({
  root: { alignItems: "flex-end", gap: 6 },
  disabled: { opacity: 0.4 },
  row: { alignItems: "flex-end", flexDirection: "row", gap: 8 },
  slot: {
    alignItems: "center",
    height: 56,
    justifyContent: "center",
    width: 80,
  },
});
