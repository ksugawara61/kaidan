import {
  learnedSkills,
  SKILL_DEFS,
  skillCost,
  skillPower,
} from "../../domain/game/shared/job/index.ts";
import {
  BOSS_PRAY_PERCENT,
  spellPower,
} from "../../domain/game/sub-domains/floor/sub-domains/boss/index.ts";
import type { Enemy } from "../../domain/game/sub-domains/floor/sub-domains/enemy/types.ts";
import type { GameState, SkillKind } from "../../domain/game/types.ts";
import { hurtEnemy } from "../combat/index.ts";
import { afflictEnemy } from "../condition/index.ts";
import { withLog } from "../shared/index.ts";
import { blast, knock } from "../staff/index.ts";
import { flight } from "../throw/index.ts";
import { roar, smash, sweep } from "./martial.ts";

/** 向いている方向の最初の敵への効き目（火の玉・吹き飛ばし・眠り） */
const AIMED: Readonly<
  Partial<
    Record<
      SkillKind,
      (state: GameState, enemy: Enemy, power: number) => GameState
    >
  >
> = {
  fireball: (state, enemy, power) =>
    hurtEnemy(state, enemy, spellPower(enemy.kind, power)),
  gust: (state, enemy, power) => knock(state, enemy, state.hero.facing, power),
  lull: (state, enemy) => afflictEnemy(state, enemy, "sleep"),
};

/** 祈って、最大体力の power % を戻す。ボスの大部屋では BOSS_PRAY_PERCENT だけしか届かない（道中は変わらない） */
const pray = (state: GameState, power: number): GameState => {
  const { player } = state.hero;
  const percent = state.floor.boss ? BOSS_PRAY_PERCENT[state.dungeon] : 100;
  const hp = Math.min(
    player.maxHp,
    player.hp + Math.ceil((player.maxHp * power * percent) / 10000),
  );
  return {
    ...state,
    hero: { ...state.hero, player: { ...player, hp } },
    log: withLog(state.log, `体力が ${hp - player.hp} 戻った。`),
  };
};

/** 向けずに効く技（祈る・雷・戦士の技） */
const UNAIMED: Readonly<
  Partial<Record<SkillKind, (state: GameState, power: number) => GameState>>
> = {
  pray,
  thunder: blast,
  smash,
  sweep,
  roar: (state) => roar(state),
};

/** 使った技の効き目。向ける技は向いている方向へまっすぐ飛び、最初の敵に当たる */
const effect = (state: GameState, kind: SkillKind): GameState => {
  const power = skillPower(kind, state.hero.level);
  const unaimed = UNAIMED[kind];
  if (unaimed) return unaimed(state, power);
  const aimed = AIMED[kind];
  const { enemy } = flight(state, state.hero.player.pos, state.hero.facing);
  if (!aimed || !enemy)
    return { ...state, log: withLog(state.log, "何にも当たらなかった。") };
  return aimed(state, enemy, power);
};

/** 技を使えない理由。使えるなら undefined */
export const refuseSkill = (
  state: GameState,
  kind: SkillKind,
): string | undefined => {
  const def = SKILL_DEFS[kind];
  if (!learnedSkills(state.job, state.hero.level).includes(kind))
    return `${def.name}はまだ使えない。`;
  // 体力で払う技は、払って倒れることのないよう払った後に 1 以上残す
  if (def.pays === "hp")
    return state.hero.player.hp <= skillCost(kind, state.hero.player.maxHp)
      ? "体力が足りない。"
      : undefined;
  if (state.hero.fullness < def.cost) return "お腹が空いていて力が出ない。";
  return undefined;
};

/** 技を使ったときの記録。祈る・戦士の技・呪文で言い方を変える */
const usedLine = (kind: SkillKind): string => {
  const def = SKILL_DEFS[kind];
  if (kind === "pray") return "祈った。";
  return def.pays === "hp" ? `${def.name}！` : `${def.name}を唱えた。`;
};

/** 技を使う。満腹度か体力で払い、効き目を出す。使えるかは先に refuseSkill で確かめる */
export const useSkill = (state: GameState, kind: SkillKind): GameState => {
  const { pays } = SKILL_DEFS[kind];
  const { player } = state.hero;
  const cost = skillCost(kind, player.maxHp);
  const paid =
    pays === "hp"
      ? {
          ...state,
          hero: { ...state.hero, player: { ...player, hp: player.hp - cost } },
        }
      : {
          ...state,
          hero: { ...state.hero, fullness: state.hero.fullness - cost },
        };
  return effect({ ...paid, log: withLog(state.log, usedLine(kind)) }, kind);
};
