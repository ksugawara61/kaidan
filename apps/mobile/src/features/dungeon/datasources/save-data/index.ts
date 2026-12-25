import { deserialize, type GameState, serialize } from "@kaidan/core";
import AsyncStorage from "@react-native-async-storage/async-storage";

const KEY = "kaidan/save/v1";

/** 中断したゲームを読む。セーブがない、または壊れているときは undefined */
export const getSaveData = async (): Promise<GameState | undefined> => {
  const json = await AsyncStorage.getItem(KEY);
  return json ? deserialize(json) : undefined;
};

/** 状態をそのまま JSON で保存する。毎手呼ばれるので、待たずに投げてよい */
export const setSaveData = async (state: GameState): Promise<void> => {
  await AsyncStorage.setItem(KEY, serialize(state));
};
