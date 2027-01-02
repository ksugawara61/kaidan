import { fixture, testItem } from "#game/rules/turn/fixture.ts";
import { freshBoss } from "#game/sub-domains/floor/sub-domains/boss/index.ts";
import { bossTurn } from "#game/sub-domains/floor/sub-domains/boss/rules/fight/index.ts";
import type { EnemyKind, GameEvent, GameState, ItemKind } from "#game/types.ts";
import type { Rng } from "../rng/index.ts";

/** いつも小さいほうを返す乱数（大技はいつも出す） */
export const LOW: Rng = {
  next: () => 0,
  int: (min) => min,
  pick: (xs) => xs[0] as never,
  state: () => 1,
};

/** 装備している武器と盾の種類 */
export const equippedKinds = (s: GameState) =>
  [s.bag.equipment.weapon, s.bag.equipment.shield].map(
    (id) => s.bag.inventory.find((i) => i.id === id)?.kind,
  );

/** kind を装備した状態にする（武器か盾かは slot） */
export const wearing = (
  state: GameState,
  kind: ItemKind,
  slot: "weapon" | "shield",
): GameState => ({
  ...state,
  bag: {
    ...state.bag,
    inventory: [testItem(kind, { id: 50 })],
    equipment: { [slot]: 50 },
  },
});

/** 最下階で、ボス（"B"、既定は岩角の獣）が stunned 手の隙のある状態 */
export const lair = (
  rows: readonly string[],
  stunned = 0,
  kind: EnemyKind = "horned-beast",
): GameState => {
  const base = fixture(rows, { playerHp: 200 });
  return {
    ...base,
    hero: { ...base.hero, player: { ...base.hero.player, maxHp: 200 } },
    dungeon: "shallow",
    depth: 5,
    floor: {
      ...base.floor,
      boss: { ...freshBoss(), stunned },
      enemies: base.floor.enemies.map((e) => ({ ...e, kind })),
    },
  };
};

export const ROW = [
  "##############",
  "#............#",
  "#.@.......B..#",
  "#............#",
  "#............#",
  "##############",
];

export const boss = (s: GameState) => {
  const found = s.floor.enemies[0];
  if (!found) throw new Error("ボスがいない");
  return found;
};

/** 突進の構えから放つまで、ボスに 2 回動かして受けた痛手 */
export const chargeTaken = (state: GameState): number => {
  const ctx = { rng: LOW, armor: 0 };
  const warned = bossTurn(state, ctx, boss(state)).state;
  const hit = bossTurn(warned, ctx, boss(warned)).state;
  return state.hero.player.hp - hit.hero.player.hp;
};

export const damages = (events: readonly GameEvent[]): number[] =>
  events.flatMap((e) => (e.type === "damage" ? [e.amount] : []));

export const attackRight = { type: "attack", dir: "right" } as const;

/** 大技を構えてから放つまで、ボスに turns 回動かして受けた痛手（飛びかかりは 3 回、氷柱落としは 2 回） */
export const movesTaken = (state: GameState, turns: number): number => {
  const ctx = { rng: LOW, armor: 0 };
  let s = state;
  for (let n = 0; n < turns; n++) s = bossTurn(s, ctx, boss(s)).state;
  return state.hero.player.hp - s.hero.player.hp;
};
