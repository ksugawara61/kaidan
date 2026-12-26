import type { FC } from "react";
import { Pressable, StyleSheet, Text, TextInput, View } from "react-native";

type Props = {
  /** 今付けている名前（なければ空） */
  note: string;
  /** 入力を確かめた。空なら名前を消す */
  onSubmit: (text: string) => void;
  onCancel: () => void;
};

/** 分からない道具に付ける名前の入力欄。送るか「やめる」で閉じる */
export const LabelEditor: FC<Props> = ({ note, onSubmit, onCancel }) => (
  <View style={styles.root}>
    <TextInput
      accessibilityLabel="付ける名前"
      autoFocus
      defaultValue={note}
      maxLength={12}
      placeholder="たぶん回復 など"
      placeholderTextColor="#6a6d80"
      returnKeyType="done"
      style={styles.input}
      onSubmitEditing={(e) => onSubmit(e.nativeEvent.text)}
    />
    <Pressable accessibilityRole="button" onPress={onCancel}>
      <Text style={styles.cancel}>やめる</Text>
    </Pressable>
  </View>
);

const styles = StyleSheet.create({
  root: { alignItems: "center", flexDirection: "row", gap: 8 },
  input: {
    backgroundColor: "#1c1d26",
    borderColor: "#e0b84f",
    borderRadius: 8,
    borderWidth: 1,
    color: "#e8e8f0",
    flex: 1,
    fontFamily: "DotGothic16",
    fontSize: 16,
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  cancel: {
    color: "#7fc8f8",
    fontFamily: "DotGothic16",
    fontSize: 15,
    padding: 8,
  },
});
