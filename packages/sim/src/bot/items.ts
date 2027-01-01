import {
  type Action,
  type Dir,
  type GameState,
  INVENTORY_LIMIT,
  ITEM_DEFS,
  type Item,
  type ItemKind,
  isIdentified,
  tileAt,
} from "@kaidan/core";
import { canStep, occupied, STEPS } from "./grid.ts";

/** 体力がこの割合を切ったら回復の薬を飲む */
const HEAL_BELOW = 0.4;
/** 満腹度がこれを切ったら食べる */
const EAT_BELOW = 15;
/** 矢・投げるものが届くマス数（core の THROW_RANGE と同じ） */
const RANGE = 10;
/**
 * 分からない薬・石板は、階段の上で体力がこの割合以上・敵が見えないときに試す
 * （地図の石板で階を見終えたことになり、見て回るのをやめてしまわないよう、降りる直前に試す）
 */
const TRY_ABOVE = 0.7;

/** 種類が分かっている持ち物から探す（分からない薬・石板は中身を知らない扱い） */
const find = (state: GameState, kinds: readonly ItemKind[]) =>
  state.bag.inventory.find(
    (i) => kinds.includes(i.kind) && isIdentified(state.knowledge, i.kind),
  );

const use = (item: Item | undefined): Action | undefined =>
  item && { type: "use", item: item.id };

/** 装備したときの強さ（傷んで下がった分を引く） */
const strength = (item: Item): number => ITEM_DEFS[item.kind].power + item.plus;

/** 今の装備より強い武器・盾があれば、それを装備する */
const betterGear = (state: GameState): Action | undefined => {
  for (const slot of ["weapon", "shield"] as const) {
    const current = state.bag.inventory.find(
      (i) => i.id === state.bag.equipment[slot],
    );
    const best = state.bag.inventory
      .filter((i) => ITEM_DEFS[i.kind].category === slot)
      .reduce<Item | undefined>(
        (a, b) => (a && strength(a) >= strength(b) ? a : b),
        undefined,
      );
    if (
      best &&
      best.id !== current?.id &&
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
  let pos = state.hero.player.pos;
  for (let n = 0; n < RANGE; n++) {
    if (!canStep(state, pos, step)) return false;
    pos = { x: pos.x + step.x, y: pos.y + step.y };
    if (occupied(state, pos)) return n > 0;
  }
  return false;
};

/** 一直線上の敵に向けて振る杖。回数が残っていて種類が分かっているもの（封印は特技を持つ敵向けなので使わない） */
const staffFor = (state: GameState): Item | undefined =>
  state.bag.inventory.find(
    (i) =>
      ITEM_DEFS[i.kind].category === "staff" &&
      i.kind !== "staff-seal" &&
      i.count > 0 &&
      isIdentified(state.knowledge, i.kind),
  );

/** 離れた敵が一直線上にいて杖か矢があれば、向き直ってから振る・撃つ */
const shoot = (state: GameState): Action | undefined => {
  const arrows = staffFor(state) ?? find(state, ["arrow"]);
  if (!arrows) return undefined;
  const dir = STEPS.map((s) => s.dir).find((d) => enemyInLine(state, d));
  if (!dir) return undefined;
  return dir === state.hero.facing ? use(arrows) : { type: "face", dir };
};

const visibleEnemies = (state: GameState): number =>
  state.floor.enemies.filter(
    (e) => state.floor.visible[e.pos.y * state.floor.map.width + e.pos.x],
  ).length;

/** 装備している武器か盾が傷んでいて、見える所に敵がいなければ砥石で研ぐ */
const sharpen = (state: GameState): Action | undefined => {
  const { weapon, shield } = state.bag.equipment;
  const dull = state.bag.inventory.some(
    (i) => (i.id === weapon || i.id === shield) && i.plus < 0,
  );
  if (!dull || visibleEnemies(state) > 0) return undefined;
  return use(find(state, ["whetstone"]));
};

/** 降りる前の安全なときに、分からない薬・石板を 1 つ試して種類を知る */
const tryUnknown = (state: GameState): Action | undefined => {
  const { hp, maxHp } = state.hero.player;
  if (tileAt(state.floor.map, state.hero.player.pos) !== "stairs")
    return undefined;
  if (hp < maxHp * TRY_ABOVE || visibleEnemies(state) > 0) return undefined;
  return use(
    state.bag.inventory.find((i) => !isIdentified(state.knowledge, i.kind)),
  );
};

/** 体力が少なければ回復の薬（なければ眠りの石板）、お腹が減っていれば食べ物 */
const urgent = (state: GameState): Action | undefined => {
  const { hp, maxHp } = state.hero.player;
  // 回復の薬がなければ、見えている敵を眠らせて立て直す
  const potion =
    hp < maxHp * HEAL_BELOW
      ? (use(find(state, ["potion-heal"])) ??
        (visibleEnemies(state) > 0
          ? use(find(state, ["tablet-sleep"]))
          : undefined))
      : undefined;
  if (potion || state.hero.fullness >= EAT_BELOW) return potion;
  return use(find(state, ["bread", "big-bread"]));
};

/**
 * 持ち物を使う手。危ないときに回復・食事、敵のいないときの研ぎ、強い装備への持ち替え、
 * すぐ効く薬、敵が多いときの雷、離れた敵への矢、分からない道具を試す順に考える。
 * 使う物がなければ undefined
 */
export const chooseItemAction = (state: GameState): Action | undefined =>
  putBack(state) ?? choosePaid(paidOnly(state)) ?? discard(state);

/** 種類が分かっていて、使うと損をする薬・石板 */
const HARMFUL: readonly ItemKind[] = [
  "potion-poison",
  "potion-confuse",
  "potion-sleep",
  "tablet-hunger",
];

/** 装備している同じ分類の物の強さ（なければ -1） */
const equippedStrength = (state: GameState, item: Item): number => {
  const category = ITEM_DEFS[item.kind].category;
  if (category !== "weapon" && category !== "shield") return -1;
  const id = state.bag.equipment[category];
  const current = state.bag.inventory.find((i) => i.id === id);
  return current ? strength(current) : -1;
};

/**
 * 持っていても役に立たない物。損をすると分かっている薬・石板、使い切った杖、
 * 今の装備より強くない武器・盾（装備している物は除く）
 */
export const isJunk = (state: GameState, item: Item): boolean => {
  const { category } = ITEM_DEFS[item.kind];
  if (
    item.id === state.bag.equipment.weapon ||
    item.id === state.bag.equipment.shield
  )
    return false;
  if (category === "weapon" || category === "shield")
    return strength(item) <= equippedStrength(state, item);
  if (!isIdentified(state.knowledge, item.kind)) return false;
  return (
    HARMFUL.includes(item.kind) || (category === "staff" && item.count === 0)
  );
};

/** 持ち物がいっぱいなら、役に立たない物を足元（空いていれば）に置いて空ける */
const discard = (state: GameState): Action | undefined => {
  if (state.bag.inventory.length < INVENTORY_LIMIT) return undefined;
  const { x, y } = state.hero.player.pos;
  if (state.floor.items.some((f) => f.pos.x === x && f.pos.y === y))
    return undefined;
  const junk = state.bag.inventory.find((i) => isJunk(state, i));
  return junk && { type: "drop", item: junk.id };
};

/** 払えない物を店で拾ってしまったら、最後に拾った物を足元（空いていれば）に戻す */
const putBack = (state: GameState): Action | undefined => {
  const owed = state.bag.inventory.reduce((sum, i) => sum + (i.unpaid ?? 0), 0);
  const item = state.bag.inventory.findLast((i) => i.unpaid !== undefined);
  const { x, y } = state.hero.player.pos;
  const free = !state.floor.items.some((f) => f.pos.x === x && f.pos.y === y);
  return item && free && owed > state.bag.gold
    ? { type: "drop", item: item.id }
    : undefined;
};

/**
 * 払っていない物は使えないので、持ち物から外して考える。
 * 怒っていない店主は狙わないので、敵からも外す
 */
const paidOnly = (state: GameState): GameState => {
  const calm =
    state.floor.shop && !state.floor.shop.angry ? state.floor.shop.keeper : -1;
  return {
    ...state,
    bag: {
      ...state.bag,
      inventory: state.bag.inventory.filter((i) => i.unpaid === undefined),
    },
    floor: {
      ...state.floor,
      enemies: state.floor.enemies.filter((e) => e.id !== calm),
    },
  };
};

const choosePaid = (state: GameState): Action | undefined =>
  urgent(state) ??
  sharpen(state) ??
  betterGear(state) ??
  use(find(state, ["potion-life", "potion-strength"])) ??
  (visibleEnemies(state) >= 2
    ? use(find(state, ["tablet-blast"]))
    : undefined) ??
  shoot(state) ??
  tryUnknown(state);
