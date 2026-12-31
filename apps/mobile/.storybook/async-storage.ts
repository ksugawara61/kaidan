/**
 * Storybook だけで使う AsyncStorage の置き換え（main.ts の viteFinal で差し替える）。
 *
 * web の AsyncStorage は localStorage に書くので、そのままだと
 * - ボード（canvas-comments）に並べたストーリーの iframe どうしが同じキー（kaidan/save/v1 など）を読み書きし、
 *   後から読み込んだストーリーのセーブで、先に開いた枠の状態が入れ替わる
 * - 同じオリジン（github.io/kaidan/）で遊んでいるゲーム本体のセーブを、ストーリーを開くたびに上書きする
 * ストーリーの iframe ごとにメモリーに持てば、どちらも起きない。ストーリーは loaders で毎回セーブを置くので、
 * 再読み込みで消えても困らない。
 */
const items = new Map<string, string>();

const AsyncStorage = {
  clear: async (): Promise<void> => {
    items.clear();
  },
  getAllKeys: async (): Promise<readonly string[]> => [...items.keys()],
  getItem: async (key: string): Promise<string | null> =>
    items.get(key) ?? null,
  removeItem: async (key: string): Promise<void> => {
    items.delete(key);
  },
  setItem: async (key: string, value: string): Promise<void> => {
    items.set(key, value);
  },
};

export default AsyncStorage;
