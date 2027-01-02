import { damage } from "#game/rules/combat/index.ts";
import { setPlayerHp, withEvents, withLog } from "#game/rules/shared/index.ts";
import { equippedGear } from "#game/sub-domains/bag/index.ts";
import { wearSlot } from "#game/sub-domains/bag/sub-domains/wear/rules/index.ts";
import { BOSS_MOVES } from "#game/sub-domains/floor/sub-domains/boss/index.ts";
import { movePower } from "#game/sub-domains/floor/sub-domains/boss/parts.ts";
import type { Telegraph } from "#game/sub-domains/floor/sub-domains/boss/types.ts";
import { nearestCell } from "#game/sub-domains/floor/sub-domains/enemy/footprint.ts";
import { ENEMY_STATS } from "#game/sub-domains/floor/sub-domains/enemy/stats.ts";
import type { Enemy } from "#game/sub-domains/floor/sub-domains/enemy/types.ts";
import type { GameState } from "#game/types.ts";
import type { Rng } from "#shared/rng/index.ts";

const nameOf = (boss: Enemy): string => ENEMY_STATS[boss.kind].name;

/** 大技が当たった。ボスの攻撃力の power % で殴る。ctx は乱数と、盾による防御の上乗せ */
export const strike = (
  state: GameState,
  ctx: { readonly rng: Rng; readonly armor: number },
  boss: Enemy,
  telegraph: Telegraph,
): GameState => {
  const { player } = state.hero;
  const def = BOSS_MOVES[telegraph.move];
  // 部位を壊していれば、その部位を使う大技は弱まる
  const power = movePower(
    state.floor.boss,
    boss.kind,
    telegraph.move,
    def.power,
  );
  const atk = Math.round((boss.atk * power) / 100);
  const guard = { ...player, def: player.def + ctx.armor };
  const raw = damage(ctx.rng, { ...boss, atk }, guard);
  // 岩角の盾は突進を、灰竜の盾は火の息を半分（切り上げ）に抑える
  const shield = equippedGear(state.bag.inventory, state.bag.equipment.shield);
  const dmg = shield?.guards === telegraph.move ? Math.ceil(raw / 2) : raw;
  const hit = withEvents(state, {
    type: "attack",
    attacker: boss.id,
    from: nearestCell(boss, player.pos),
    to: player.pos,
    target: player.id,
  });
  const hurt = {
    ...setPlayerHp(hit, player.hp - dmg),
    log: withLog(
      state.log,
      `${nameOf(boss)}の攻撃。${def.name}で ${dmg} のダメージ。`,
    ),
  };
  // 大技を受けた盾も傷む
  return wearSlot(hurt, "shield");
};
