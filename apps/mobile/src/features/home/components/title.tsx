import type { FC } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";

type Props = {
  /** 遊んでいる途中の冒険がある */
  canContinue: boolean;
  onStart: () => void;
  onContinue: () => void;
  onRecords: () => void;
  /** 素材で装備を作り、持ち込む装備を選ぶ */
  onWorkshop: () => void;
  /** 倒したボスの回数と大きさを見る */
  onBestiary: () => void;
};

/** タイトル画面。新しく冒険に出るか、続きから遊ぶか、工房で装備を作るか、討伐図鑑か記録を見る */
export const Title: FC<Props> = ({
  canContinue,
  onStart,
  onContinue,
  onRecords,
  onWorkshop,
  onBestiary,
}) => (
  <View style={styles.root}>
    <Text style={styles.title}>kaidan</Text>
    <Text style={styles.sub}>最下階の主を討ち取る</Text>
    <View style={styles.buttons}>
      <Pressable style={styles.primary} onPress={onStart}>
        <Text style={styles.primaryLabel}>冒険に出る</Text>
      </Pressable>
      {canContinue && (
        <Pressable style={styles.secondary} onPress={onContinue}>
          <Text style={styles.label}>続きから</Text>
        </Pressable>
      )}
      <Pressable style={styles.secondary} onPress={onWorkshop}>
        <Text style={styles.label}>工房</Text>
      </Pressable>
      <Pressable style={styles.secondary} onPress={onBestiary}>
        <Text style={styles.label}>討伐図鑑</Text>
      </Pressable>
      <Pressable style={styles.secondary} onPress={onRecords}>
        <Text style={styles.label}>記録</Text>
      </Pressable>
    </View>
  </View>
);

const styles = StyleSheet.create({
  root: { alignItems: "center", flex: 1, gap: 12, justifyContent: "center" },
  title: { color: "#e0b84f", fontFamily: "DotGothic16", fontSize: 44 },
  sub: {
    color: "#9a9db0",
    fontFamily: "DotGothic16",
    fontSize: 15,
    marginBottom: 32,
  },
  buttons: { alignItems: "stretch", gap: 12, width: 220 },
  primary: {
    alignItems: "center",
    backgroundColor: "#e0b84f",
    borderRadius: 8,
    paddingVertical: 14,
  },
  primaryLabel: { color: "#0b0b10", fontFamily: "DotGothic16", fontSize: 17 },
  secondary: {
    alignItems: "center",
    borderColor: "#5b5f73",
    borderRadius: 8,
    borderWidth: 1,
    paddingVertical: 12,
  },
  label: { color: "#e8e8f0", fontFamily: "DotGothic16", fontSize: 16 },
});
