import {
  type Action,
  type Dir,
  type GameState,
  ITEM_DEFS,
  type Item,
  type ItemKind,
} from "@kaidan/core";
import { canStep, occupied, STEPS } from "./grid.ts";

/** 体力がこの割合を切ったら回復の薬を飲む */
const HEAL_BELOW = 0.4;
/** 満腹度がこれを切ったら食べる */
const EAT_BELOW = 15;
/** 矢・投げるものが届くマス数（core の THROW_RANGE と同じ） */
const RANGE = 10;

const find = (state: GameState, kinds: readonly ItemKind[]) =>
  state.inventory.find((i) => kinds.includes(i.kind));

const use = (item: Item | undefined): Action | undefined =>
  item && { type: "use", item: item.id };

/** 装備したときの強さ */
const strength = (item: Item): number => ITEM_DEFS[item.kind].power + item.plus;

/** 今の装備より強い武器・盾があれば、それを装備する */
const betterGear = (state: GameState): Action | undefined => {
  for (const slot of ["weapon", "shield"] as const) {
    const current = state.inventory.find((i) => i.id === state.equipment[slot]);
    const best = state.inventory
      .filter((i) => ITEM_DEFS[i.kind].category === slot)
      .reduce<Item | undefined>(
        (a, b) => (a && strength(a) >= strength(b) ? a : b),
        undefined,
      );
    if (
      best &&
      best !== current &&
      (!current || strength(best) > strength(current))
    )
      return use(best);
  }
  return undefined;
};

/** まっすぐ dir の方向に、壁にさえぎられずに見える敵がいるか */
const enemyInLine = (state: GameState, dir: Dir): boolean => {
  const step = STEPS.find((s) => s.dir === dir);
  if (!step) return false;
  let pos = state.player.pos;
  for (let n = 0; n < RANGE; n++) {
    if (!canStep(state, pos, step)) return false;
    pos = { x: pos.x + step.x, y: pos.y + step.y };
    if (occupied(state, pos)) return n > 0;
  }
  return false;
};

/** 離れた敵が一直線上にいて矢があれば、向き直ってから撃つ */
const shoot = (state: GameState): Action | undefined => {
  const arrows = find(state, ["arrow"]);
  if (!arrows) return undefined;
  const dir = STEPS.map((s) => s.dir).find((d) => enemyInLine(state, d));
  if (!dir) return undefined;
  return dir === state.facing ? use(arrows) : { type: "face", dir };
};

const visibleEnemies = (state: GameState): number =>
  state.enemies.filter(
    (e) => state.visible[e.pos.y * state.map.width + e.pos.x],
  ).length;

/**
 * 持ち物を使う手。危ないときに回復・食事、強い装備への持ち替え、すぐ効く薬、
 * 敵が多いときの雷、離れた敵への矢の順に考える。使う物がなければ undefined
 */
export const chooseItemAction = (state: GameState): Action | undefined => {
  const { hp, maxHp } = state.player;
  if (hp < maxHp * HEAL_BELOW) {
    const potion = use(find(state, ["potion-heal"]));
    if (potion) return potion;
  }
  if (state.fullness < EAT_BELOW) {
    const food = use(find(state, ["bread", "big-bread"]));
    if (food) return food;
  }
  return (
    betterGear(state) ??
    use(find(state, ["potion-life", "potion-strength"])) ??
    (visibleEnemies(state) >= 2
      ? use(find(state, ["tablet-blast"]))
      : undefined) ??
    shoot(state)
  );
};
