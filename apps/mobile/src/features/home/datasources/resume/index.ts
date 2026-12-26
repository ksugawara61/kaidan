import { deserialize } from "@kaidan/core";
import AsyncStorage from "@react-native-async-storage/async-storage";

/** dungeon の datasources/save-data と同じ場所。タイトルで「続きから」を出すかだけを見る */
const KEY = "kaidan/save/v1";

/** 遊んでいる途中の冒険のセーブがあるか */
export const getResumeData = async (): Promise<boolean> => {
  const json = await AsyncStorage.getItem(KEY);
  return (json ? deserialize(json) : undefined)?.status === "playing";
};
