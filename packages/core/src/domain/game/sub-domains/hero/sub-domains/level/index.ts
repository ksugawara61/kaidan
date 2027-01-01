import type { Actor } from "../../../../shared/actor/types.ts";
import { type Growth, JOB_DEFS } from "../../../../shared/job/index.ts";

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

/** レベルを 1 上げる。最大 HP が伸びた分だけ今の HP も回復する。攻撃・防御は職業ごとの間隔で伸びる */
const levelUp = (player: Actor, level: number, growth: Growth): Actor => ({
  ...player,
  hp: player.hp + growth.maxHp,
  maxHp: player.maxHp + growth.maxHp,
  atk:
    player.atk +
    Math.floor(level * growth.atk) -
    Math.floor((level - 1) * growth.atk),
  def: player.def + (level % growth.defEvery === 0 ? 1 : 0),
});

/**
 * 経験値を足し、たまった分だけレベルを上げる。一度に複数上がることもある。
 * 伸び方は職業ごと（既定は剣士）
 */
export const gainXp = (
  progress: Progress,
  amount: number,
  growth: Growth = JOB_DEFS.swordsman.growth,
): LevelUpResult => {
  let { player, level } = progress;
  let xp = progress.xp + amount;
  const levelUps: number[] = [];
  while (xp >= xpToNext(level)) {
    xp -= xpToNext(level);
    level += 1;
    player = levelUp(player, level, growth);
    levelUps.push(level);
  }
  return { player, level, xp, levelUps };
};
