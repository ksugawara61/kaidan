import type { Actor } from "../state/types.ts";

/** レベルが 1 上がるたびに伸びる能力。防御は 2 レベルごとに 1 伸びる */
export const LEVEL_UP_GAIN = { maxHp: 4, atk: 1, defEvery: 2 } as const;

/** level から次のレベルに上がるのに要る経験値。Lv 1 → 2 は 10、Lv 2 → 3 は 20 と、10 ずつ増える */
export const xpToNext = (level: number): number => level * 10;

export type Progress = {
  readonly player: Actor;
  readonly level: number;
  /** 今のレベルになってからためた経験値（次のレベルに上がると持ち越して減る） */
  readonly xp: number;
};

export type LevelUpResult = Progress & {
  /** 上がった先のレベル。上がらなければ空 */
  readonly levelUps: number[];
};

/** レベルを 1 上げる。最大 HP が伸びた分だけ今の HP も回復する */
const levelUp = (player: Actor, level: number): Actor => ({
  ...player,
  hp: player.hp + LEVEL_UP_GAIN.maxHp,
  maxHp: player.maxHp + LEVEL_UP_GAIN.maxHp,
  atk: player.atk + LEVEL_UP_GAIN.atk,
  def: player.def + (level % LEVEL_UP_GAIN.defEvery === 0 ? 1 : 0),
});

/** 経験値を足し、たまった分だけレベルを上げる。一度に複数上がることもある */
export const gainXp = (progress: Progress, amount: number): LevelUpResult => {
  let { player, level } = progress;
  let xp = progress.xp + amount;
  const levelUps: number[] = [];
  while (xp >= xpToNext(level)) {
    xp -= xpToNext(level);
    level += 1;
    player = levelUp(player, level);
    levelUps.push(level);
  }
  return { player, level, xp, levelUps };
};
