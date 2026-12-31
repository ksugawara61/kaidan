import { type Loadout, parseStash } from "@kaidan/core";
import AsyncStorage from "@react-native-async-storage/async-storage";

/** home・workshop の datasources/stash と同じ場所（工房で選んだ持ち込みを読むだけ） */
const KEY = "kaidan/stash/v1";

/** 工房で選んだ、新しい冒険に持ち込む装備。倉庫がなければ何も持ち込まない */
export const getLoadoutData = async (): Promise<Loadout> =>
  parseStash(await AsyncStorage.getItem(KEY)).loadout;
