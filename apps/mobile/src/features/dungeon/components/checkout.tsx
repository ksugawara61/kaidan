import type { FC } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { Frame } from "./frame";
import { GameText } from "./game-text";

type Props = {
  /** 店主の言葉（代金・買い取り値） */
  message: string;
  /** 「払う」のボタンの文字（売るだけなら「売る」） */
  payLabel: string;
  /** 「払わずに出る」のボタンの文字（売るだけなら「売らずに出る」） */
  leaveLabel: string;
  /** お金が足りて払える。足りなければ「払う」を押せない */
  canPay: boolean;
  onAnswer: (choice: "pay" | "back" | "leave") => void;
};

/**
 * 風呂敷の外へ出ようとしたときの店主の確認。盤面とパッドを暗くして押せなくし、
 * 払う・戻る・払わずに出るから選ばせる。窓はパッドの上に出し、盤面の真ん中のプレイヤーと風呂敷を隠さない
 */
export const Checkout: FC<Props> = ({
  message,
  payLabel,
  leaveLabel,
  canPay,
  onAnswer,
}) => (
  <View style={styles.backdrop}>
    <View style={styles.window}>
      <Frame translucent={false}>
        <GameText size={12} color="#e0b84f">
          店主
        </GameText>
        <GameText size={16} color="#f4f1e6">
          {message}
        </GameText>
        <View style={styles.buttons}>
          <Pressable
            accessibilityRole="button"
            accessibilityState={{ disabled: !canPay }}
            disabled={!canPay}
            style={[styles.button, styles.pay, !canPay && styles.disabled]}
            onPress={() => onAnswer("pay")}
          >
            <Text style={styles.label}>{payLabel}</Text>
          </Pressable>
          <Pressable
            accessibilityRole="button"
            style={[styles.button, styles.back]}
            onPress={() => onAnswer("back")}
          >
            <Text style={styles.label}>戻る</Text>
          </Pressable>
          <Pressable
            accessibilityRole="button"
            style={[styles.button, styles.leave]}
            onPress={() => onAnswer("leave")}
          >
            <Text style={[styles.label, styles.leaveLabel]}>{leaveLabel}</Text>
          </Pressable>
        </View>
      </Frame>
    </View>
  </View>
);

const styles = StyleSheet.create({
  backdrop: {
    alignItems: "center",
    backgroundColor: "rgba(4, 4, 10, 0.45)",
    bottom: 0,
    justifyContent: "flex-end",
    left: 0,
    padding: 16,
    paddingBottom: 40,
    position: "absolute",
    right: 0,
    top: 0,
  },
  window: { maxWidth: 420, width: "100%" },
  buttons: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
    justifyContent: "center",
    marginTop: 12,
  },
  button: {
    borderBottomWidth: 4,
    borderColor: "#000000",
    borderRadius: 8,
    borderWidth: 2,
    minWidth: 72,
    paddingHorizontal: 14,
    paddingVertical: 10,
  },
  pay: { backgroundColor: "#d6a434", borderBottomColor: "#603e08" },
  back: { backgroundColor: "#8d92b8", borderBottomColor: "#2a2d48" },
  leave: { backgroundColor: "#7a2620", borderBottomColor: "#3a0c08" },
  disabled: { opacity: 0.4 },
  label: {
    color: "#0b0b10",
    fontFamily: "DotGothic16",
    fontSize: 16,
    textAlign: "center",
  },
  leaveLabel: { color: "#ffe2dc" },
});
